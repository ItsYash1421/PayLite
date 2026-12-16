export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "genzpay-theme";
export const DEFAULT_THEME: Theme = "dark";

export const themeBootScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t="${DEFAULT_THEME}"}document.documentElement.classList.toggle("dark",t==="dark")}catch(e){document.documentElement.classList.add("dark")}})();`;
