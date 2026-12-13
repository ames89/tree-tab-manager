import "@material/web/button/filled-button.js";
import "@material/web/button/outlined-button.js";
import "@material/web/button/text-button.js";
import "@material/web/checkbox/checkbox.js";
import "@material/web/textfield/outlined-text-field.js";
import "@material/web/tabs/tabs.js";
import "@material/web/tabs/primary-tab.js";
import "@material/web/divider/divider.js";

export default defineUnlistedScript(() => {
  const root = document.documentElement;
  root.classList.toggle("light", !!localStorage.experimentalLightBackground);

  document.addEventListener("DOMContentLoaded", () => {
    const tabs = document.querySelector<HTMLElement & { activeTab: HTMLElement | null }>("#optionsTabs");
    if (tabs) {
      const showActivePanel = () => {
        for (const tab of tabs.querySelectorAll("md-primary-tab")) {
          const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "");
          if (panel) panel.hidden = tab !== tabs.activeTab;
        }
      };
      tabs.addEventListener("change", showActivePanel);
      showActivePanel();
    }

    document.getElementById("viewExportedFileBtn")?.addEventListener("click", () =>
      document.getElementById("viewExportedFile")?.click(),
    );

    document.getElementById("experimentalLightBackground")?.addEventListener("change", (e) =>
      root.classList.toggle("light", (e.target as HTMLInputElement).checked),
    );
  });
});
