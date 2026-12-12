// Año en el footer
const yearSpan = document.getElementById("year");
if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

// Tema oscuro / claro
const body = document.body;
const themeToggle = document.getElementById("theme-toggle");
const THEME_KEY = "jj_theme";

function applyStoredTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === "dark") {
    body.classList.add("dark-theme");
    if (themeToggle) themeToggle.textContent = "☀️";
  } else {
    body.classList.remove("dark-theme");
    if (themeToggle) themeToggle.textContent = "🌙";
  }
}

applyStoredTheme();

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const isDark = body.classList.toggle("dark-theme");
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    themeToggle.textContent = isDark ? "☀️" : "🌙";
  });
}

const pdfButton = document.getElementById("pdf-btn");
const printProjectsContent = document.getElementById("print-projects-content");
const projectAppendixReady = printProjectsContent
  ? buildProjectAppendix(printProjectsContent)
  : Promise.resolve();

if (pdfButton) {
  pdfButton.addEventListener("click", async () => {
    const originalText = pdfButton.textContent;
    pdfButton.disabled = true;
    pdfButton.textContent = "Preparando portafolio...";

    try {
      await projectAppendixReady;
      await Promise.all([...document.querySelectorAll(".print-project-entry__image")]
        .map((image) => image.decode().catch(() => {})));
      window.print();
    } finally {
      pdfButton.disabled = false;
      pdfButton.textContent = originalText;
    }
  });
}

async function buildProjectAppendix(container) {
  try {
    const response = await fetch("data/projects.json");
    if (!response.ok) throw new Error("No se pudo cargar projects.json");

    const data = await response.json();
    const groups = (Array.isArray(data.groups) ? data.groups : [])
      .filter((group) => group.id !== "otros")
      .reverse();
    const fragment = document.createDocumentFragment();
    let projectNumber = 1;

    for (const group of groups) {
      const groupSection = document.createElement("section");
      groupSection.className = "print-project-group";

      const heading = document.createElement("header");
      heading.className = "print-project-group__heading";

      const title = document.createElement("h3");
      title.textContent = group.title || "Proyectos";
      heading.appendChild(title);

      if (group.description) {
        const groupDescription = document.createElement("p");
        groupDescription.textContent = group.description;
        heading.appendChild(groupDescription);
      }

      const grid = document.createElement("div");
      grid.className = "print-project-grid";
      const leadGrid = document.createElement("div");
      leadGrid.className = "print-project-grid";
      const projects = (Array.isArray(group.projects) ? group.projects : []).filter(
        (project) => !["chinoscafe copy", "municipio-web-OTRO"].includes(project.folderName)
      );

      for (const [projectIndex, project] of projects.entries()) {
        const projectPath = `${group.folder}/${project.folderName || ""}`.replace(/\/+$/, "");
        const card = document.createElement("article");
        card.className = "print-project-entry";

        const cardHeader = document.createElement("header");
        cardHeader.className = "print-project-entry__header";

        const number = document.createElement("span");
        number.className = "print-project-entry__number";
        number.textContent = String(projectNumber).padStart(2, "0");

        const name = document.createElement("h4");
        name.textContent = project.name || "Proyecto sin nombre";
        cardHeader.append(number, name);

        const meta = document.createElement("div");
        meta.className = "print-project-entry__meta";

        const period = document.createElement("span");
        period.textContent = [project.year, project.semester].filter(Boolean).join(" · ");

        meta.append(period);
        if (project.status) {
          const status = document.createElement("span");
          status.className = project.status === "Completado"
            ? "print-project-entry__status print-project-entry__status--complete"
            : "print-project-entry__status";
          status.textContent = project.status;
          meta.append(status);
        }

        const description = document.createElement("p");
        description.className = "print-project-entry__description";
        description.textContent = project.printSummary
          || await loadProjectDescription(projectPath);

        card.append(cardHeader, meta, description);

        if (project.gallery) {
          const cover = project.gallery.groups[0].images[0];
          const image = document.createElement("img");
          image.className = "print-project-entry__image";
          image.src = `${projectPath}/${cover.file}`;
          image.alt = cover.caption;
          card.append(image);
        }

        if (Array.isArray(project.printDetails) && project.printDetails.length) {
          const detailsTitle = document.createElement("h5");
          detailsTitle.className = "print-project-entry__details-title";
          detailsTitle.textContent = "Contenido y funciones";

          const details = document.createElement("ul");
          details.className = "print-project-entry__details";

          project.printDetails.forEach((detail) => {
            const item = document.createElement("li");
            item.textContent = detail;
            details.appendChild(item);
          });

          card.append(detailsTitle, details);
        }

        if (Array.isArray(project.tech) && project.tech.length) {
          const technologies = document.createElement("ul");
          technologies.className = "print-project-entry__tech";

          project.tech.forEach((technology) => {
            const item = document.createElement("li");
            item.textContent = technology;
            technologies.appendChild(item);
          });

          card.appendChild(technologies);
        }

        (projectIndex === 0 ? leadGrid : grid).appendChild(card);
        projectNumber += 1;
      }

      const lead = document.createElement("div");
      lead.className = "print-project-group__lead";
      lead.append(heading, leadGrid);
      groupSection.appendChild(lead);

      if (grid.childElementCount) {
        groupSection.appendChild(grid);
      }

      fragment.appendChild(groupSection);
    }

    container.replaceChildren(fragment);
  } catch (error) {
    console.error(error);
    container.innerHTML =
      '<p class="print-projects__error">No se pudo preparar el anexo de proyectos.</p>';
  }
}

async function loadProjectDescription(projectPath) {
  try {
    const response = await fetch(`${projectPath}/info.txt`);
    if (!response.ok) throw new Error("No se encontró info.txt");
    const text = (await response.text()).trim();
    return text || "Proyecto orientado a la aplicación práctica de conocimientos de desarrollo de software.";
  } catch {
    return "Proyecto orientado a la aplicación práctica de conocimientos de desarrollo de software.";
  }
}
