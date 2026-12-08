export const writeDraft = (storage, key, draft) => {
  try {
    storage().setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
};
