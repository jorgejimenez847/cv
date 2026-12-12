function galleryButton(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "gallery-button";
  button.textContent = label;
  button.addEventListener("click", action);
  return button;
}

function createProjectPreview(path, project) {
  const groups = project.gallery.groups;
  const slides = groups[0].images;
  const preview = document.createElement("div");
  preview.className = "project-preview";
  const frame = document.createElement("button");
  frame.type = "button";
  frame.className = "project-preview__frame";
  frame.setAttribute("aria-label", `Ampliar captura de ${project.name}`);
  const image = document.createElement("img");
  image.loading = "lazy";
  image.decoding = "async";
  frame.append(image);
  preview.append(frame);

  let index = 0;
  let hovered = false;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reducedMotion.matches;
  const controls = document.createElement("div");
  controls.className = "gallery-controls";
  const count = document.createElement("span");
  count.className = "gallery-count";

  function show(nextIndex) {
    index = (nextIndex + slides.length) % slides.length;
    const slide = slides[index];
    image.src = `${path}/${slide.file}`;
    image.alt = slide.caption;
    count.textContent = `${index + 1} / ${slides.length}`;
    if (project.gallery.autoplay && !reducedMotion.matches) {
      image.animate([
        { opacity: 0.55, transform: "translateX(0.6rem)" },
        { opacity: 1, transform: "translateX(0)" }
      ], { duration: 230, easing: "ease-out" });
    }
  }

  const open = () => openProjectGallery(path, project, index);
  frame.addEventListener("click", open);
  show(0);
  if (project.gallery.autoplay) {
    const toggle = galleryButton("", () => {
      paused = !paused;
      updateToggle();
    });
    function updateToggle() {
      toggle.textContent = paused ? "Reproducir" : "Pausar";
      toggle.setAttribute("aria-label", paused ? "Reproducir vista previa" : "Pausar vista previa");
    }
    updateToggle();
    controls.append(
      galleryButton("Anterior", () => show(index - 1)), count,
      galleryButton("Siguiente", () => show(index + 1)), toggle
    );
    preview.addEventListener("pointerenter", () => { hovered = true; });
    preview.addEventListener("pointerleave", () => { hovered = false; });
    window.setInterval(() => {
      if (!paused && !document.hidden && !hovered && !preview.contains(document.activeElement)
          && preview.getClientRects().length && !document.querySelector(".project-gallery[open]")) {
        show(index + 1);
      }
    }, 6000);
  }
  controls.append(galleryButton("Ver galería", open));
  preview.append(controls);
  return preview;
}

function openProjectGallery(path, project, initialIndex) {
  const groups = project.gallery.groups;
  const dialog = document.createElement("dialog");
  dialog.className = "project-gallery";
  dialog.setAttribute("aria-labelledby", "project-gallery-title");
  const header = document.createElement("header");
  header.className = "project-gallery__header";
  const title = document.createElement("h2");
  title.id = "project-gallery-title";
  title.textContent = project.name;
  const close = galleryButton("Cerrar", () => dialog.close());
  close.autofocus = true;
  header.append(title, close);

  const categories = document.createElement("div");
  categories.className = "gallery-controls";
  categories.setAttribute("role", "group");
  categories.setAttribute("aria-label", "Vistas por rol");
  const figure = document.createElement("figure");
  const viewport = document.createElement("div");
  viewport.className = "project-gallery__viewport";
  const image = document.createElement("img");
  const caption = document.createElement("figcaption");
  caption.setAttribute("aria-live", "polite");
  viewport.append(image);
  figure.append(viewport, caption);
  const controls = document.createElement("div");
  controls.className = "gallery-controls project-gallery__controls";
  const count = document.createElement("span");
  count.className = "gallery-count";
  let groupIndex = 0;
  let index = initialIndex;
  const zoom = galleryButton("Ampliar", () => {
    const expanded = viewport.classList.toggle("is-zoomed");
    zoom.textContent = expanded ? "Ajustar imagen" : "Ampliar";
    zoom.setAttribute("aria-pressed", String(expanded));
    if (expanded) viewport.focus();
  });
  zoom.setAttribute("aria-pressed", "false");
  viewport.tabIndex = 0;
  viewport.setAttribute("aria-label", "Captura del proyecto");

  const categoryButtons = groups.map((group, position) => {
    const button = galleryButton(group.label, () => {
      groupIndex = position;
      index = 0;
      render();
    });
    categories.append(button);
    return button;
  });

  function render() {
    const group = groups[groupIndex];
    index = (index + group.images.length) % group.images.length;
    const slide = group.images[index];
    image.src = `${path}/${slide.file}`;
    image.alt = slide.caption;
    viewport.scrollTo(0, 0);
    caption.textContent = groups.length > 1 ? `${group.label} · ${slide.caption}` : slide.caption;
    count.textContent = `${index + 1} / ${group.images.length}`;
    categoryButtons.forEach((button, position) => {
      button.setAttribute("aria-pressed", String(position === groupIndex));
    });
  }

  function step(direction) {
    index += direction;
    render();
  }

  controls.append(galleryButton("Anterior", () => step(-1)), count,
    galleryButton("Siguiente", () => step(1)), zoom);
  dialog.append(header);
  if (groups.length > 1) dialog.append(categories);
  dialog.append(figure, controls);
  dialog.addEventListener("keydown", (event) => {
    if (event.target === viewport && viewport.classList.contains("is-zoomed")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  });
  dialog.addEventListener("close", () => dialog.remove());
  document.body.append(dialog);
  render();
  dialog.showModal();
}
