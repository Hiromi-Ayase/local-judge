import { cpp } from "./cpp/adapter";
import { rust, java, python } from "./forge/languages";
import type { LanguageAdapter } from "../judge/types";
export const languages: readonly LanguageAdapter[] = [cpp, rust, java, python];
