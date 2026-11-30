"use client";

import { useState } from "react";

export const Counter = () => {
  const [count, setCount] = useState(0);
  return <button id="mdx-counter" type="button" onClick={() => setCount(value => value + 1)}>Count: {count}</button>;
};

