import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createReviewPacket } from "./review-packet.mjs";

const locales = ["ko", "en", "ja", "zh"];
const splits = ["development", "holdout"];
const labels = ["preferred", "acceptable", "minor-disruption", "major-disruption"];
const validIdentity = value => typeof value === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(value);
const validDate = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const hasReason = value => typeof value === "string" && value.trim().length > 0;
const keyOf = (id, offset) => JSON.stringify([id, offset]);

export const createReviewReport = (fixtures, packets, { split = "development", candidate = null, adjudications = [] } = {}) => {
  if (!splits.includes(split)) throw new TypeError("Unknown corpus split");
  if (split === "holdout" && !/^[a-f0-9]{40}$/.test(candidate ?? "")) throw new TypeError("Holdout reporting requires a frozen candidate commit SHA");
  if (!Array.isArray(packets) || !Array.isArray(adjudications)) throw new TypeError("Expected packet and adjudication arrays");
  const reference = new Map(createReviewPacket(fixtures).fixtures.map(item => [item.id, item]));
  const reviews = new Map();
  const submissions = new Set();
  for (const packet of packets) {
    if (packet?.schemaVersion !== 1 || packet.offsetUnit !== "UTF-16" || !validIdentity(packet.reviewer) || !validDate(packet.reviewedAt) || !Array.isArray(packet.fixtures) || !packet.fixtures.length) {
      throw new TypeError("Invalid completed review packet metadata");
    }
    for (const item of packet.fixtures) {
      const expected = reference.get(item.id);
      if (!expected || item.text !== expected.text || item.locale !== expected.locale || item.split !== expected.split ||
        !Array.isArray(item.boundaries) || item.boundaries.length !== expected.boundaries.length) {
        throw new TypeError(`Review fixture does not match corpus: ${item.id}`);
      }
      const submission = keyOf(item.id, packet.reviewer);
      if (submissions.has(submission)) throw new TypeError(`Duplicate reviewer submission: ${item.id}`);
      submissions.add(submission);
      for (const [index, boundary] of item.boundaries.entries()) {
        if (boundary.offset !== expected.boundaries[index].offset ||
          (boundary.label === null ? boundary.reason !== null : !labels.includes(boundary.label) || !hasReason(boundary.reason))) {
          throw new TypeError(`Invalid boundary annotation: ${item.id} at index ${index}`);
        }
        if (boundary.label === null) continue;
        const key = keyOf(item.id, boundary.offset);
        if (!reviews.has(key)) reviews.set(key, []);
        reviews.get(key).push({ reviewer: packet.reviewer, label: boundary.label });
      }
    }
  }
  const votesFor = key => [...(reviews.get(key) ?? [])].sort((a, b) => a.reviewer < b.reviewer ? -1 : a.reviewer > b.reviewer ? 1 : 0);
  const decisions = new Map();
  for (const decision of adjudications) {
    const key = keyOf(decision.fixtureId, decision.offset);
    const votes = votesFor(key);
    const observed = new Set(votes.map(vote => vote.label));
    if (decisions.has(key) || observed.size < 2 || !validIdentity(decision.adjudicator) ||
      votes.some(vote => vote.reviewer === decision.adjudicator) || !validDate(decision.reviewedAt) ||
      !labels.includes(decision.label) || !hasReason(decision.reason) ||
      !Array.isArray(decision.votes) || decision.votes.length !== votes.length ||
      decision.votes.some((vote, i) => vote.reviewer !== votes[i].reviewer || vote.label !== votes[i].label)) {
      throw new TypeError(`Invalid or stale adjudication: ${decision.fixtureId} at ${decision.offset}`);
    }
    decisions.set(key, { label: decision.label, adjudicator: decision.adjudicator });
  }
  const byLocale = Object.fromEntries(locales.map(locale => [locale, {
    boundaries: 0, atLeastOne: 0, multipleReviewers: 0, agreed: 0, adjudicated: 0, unresolved: 0, reviewed: 0,
  }]));
  const records = [];
  const disagreements = [];
  for (const fixture of reference.values()) {
    if (fixture.split !== split) continue;
    const count = byLocale[fixture.locale];
    if (!count) throw new TypeError(`Unsupported locale: ${fixture.locale}`);
    for (const boundary of fixture.boundaries) {
      count.boundaries++;
      const key = keyOf(fixture.id, boundary.offset);
      const votes = votesFor(key);
      if (votes.length) count.atLeastOne++;
      if (votes.length < 2) continue;
      count.multipleReviewers++;
      const unanimous = votes.every(vote => vote.label === votes[0].label);
      const decision = decisions.get(key);
      if (unanimous) count.agreed++;
      else if (decision !== undefined) count.adjudicated++;
      else {
        count.unresolved++;
        disagreements.push({ fixtureId: fixture.id, locale: fixture.locale, offset: boundary.offset, votes });
        continue;
      }
      count.reviewed++;
      records.push({ fixtureId: fixture.id, locale: fixture.locale, offset: boundary.offset, label: unanimous ? votes[0].label : decision.label, status: unanimous ? "agreement" : "adjudicated", reviewers: votes.map(vote => vote.reviewer), ...(unanimous ? {} : { adjudicator: decision.adjudicator }) });
    }
  }
  return { schemaVersion: 1, split, candidate, byLocale, records, disagreements };
};

export const parseReviewArguments = args => {
  const packetPaths = [];
  let split = "development";
  let candidate = null;
  let adjudicationPath = null;
  for (const arg of args) {
    if (arg.startsWith("--packet=") && arg.length > 9) packetPaths.push(arg.slice(9));
    else if (arg === "--holdout") split = "holdout";
    else if (arg.startsWith("--candidate=")) candidate = arg.slice(12);
    else if (arg.startsWith("--adjudications=")) adjudicationPath = arg.slice(16);
    else throw new TypeError(`Unknown review argument: ${arg}`);
  }
  const readJson = path => JSON.parse(readFileSync(path, "utf8"));
  return { packets: packetPaths.map(readJson), split, candidate, adjudications: adjudicationPath === null ? [] : readJson(adjudicationPath) };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fixtures = JSON.parse(readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"));
  const { packets, ...options } = parseReviewArguments(process.argv.slice(2));
  process.stdout.write(JSON.stringify(createReviewReport(fixtures, packets, options), null, 2) + "\n");
}
