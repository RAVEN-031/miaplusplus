import {
  localizeMessage,
  translate,
  type Language,
  type Message,
  type MessageValues,
} from "./messages";

const storageKey = "mia-language";

function initialLanguage(): Language {
  if (typeof navigator === "undefined") return "en";
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "en" || saved === "id") return saved;
  } catch {
    // Use the device language when local storage is unavailable.
  }
  return navigator.language.toLowerCase().split("-")[0] === "id" ? "id" : "en";
}

class Locale {
  language = $state<Language>(initialLanguage());

  get tag() {
    return this.language === "id" ? "id-ID" : "en-GB";
  }

  apply() {
    document.documentElement.lang = this.language;
  }

  set(language: string) {
    if (language !== "en" && language !== "id") return;
    this.language = language;
    this.apply();
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // Keep the language for the rest of this session.
    }
  }
}

export const locale = new Locale();

export const languages = [
  { value: "en", name: "English" },
  { value: "id", name: "Bahasa Indonesia" },
] as const;

export const t = (message: Message, values?: MessageValues) =>
  translate(locale.language, message, values);

export const serviceMessage = (message: string) =>
  localizeMessage(locale.language, message);
