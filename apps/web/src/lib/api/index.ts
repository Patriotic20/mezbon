"use client";

import { mezbonApi } from "./mezbon";

/** Every page talks to the real API through this adapter (see ./mezbon.ts). */
export const api = mezbonApi;

export * from "./types";
export { ApiError } from "./client";
