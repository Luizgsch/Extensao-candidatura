import { writeSelection } from "../controls/selection-write";
import { selectionFields } from "../controls/selection-fields";
import type { AppState } from "../../shared/types";
import { normalizeText } from "../../core/normalization";
import { isVisible } from "../controls/visibility";
import { setNativeValue } from "../controls/native";

const sections =
  /^(informacoes pessoais|perfil profissional|experiencia profissional|formacao academica|cursos e certificacoes|idiomas|competencias|pretensao salarial|informacoes complementares|diversidade)( obrigatorio| \d+)?$/;
const pause = () => new Promise((resolve) => setTimeout(resolve, 80));

export async function preparePandape(organization?: string, current = false) {
  if (!location.hostname.endsWith(".pandape.infojobs.com.br")) return;
  const form = document.getElementById("formSendCV");
  if (!(form instanceof HTMLFormElement)) return;
  for (const button of form.querySelectorAll<HTMLElement>(
    "button,[role=button]",
  )) {
    const title = normalizeText(
      (button.textContent ?? "").replace(/\p{Co}/gu, ""),
    );
    if (!sections.test(title) || !isVisible(button)) continue;
    const panel = button.closest("li");
    if (
      !panel ||
      [...panel.querySelectorAll("input,select,textarea,button,a")].some(
        (node) => node !== button && !button.contains(node) && isVisible(node),
      )
    )
      continue;
    if (button instanceof HTMLButtonElement && button.type === "submit")
      continue;
    button.click();
    await pause();
  }

  if (!organization) return;
  const existing = [
    ...form.querySelectorAll<HTMLInputElement>(
      'input[id^="Experiences_"][id$="__Company"]',
    ),
  ];
  if (
    existing.some(
      (input) =>
        normalizeText(
          input.value.replace(/,\s*alocad[oa]\s+(?:na|no|em)\s+.+$/i, ""),
        ) === normalizeText(organization),
    )
  )
    return;
  let input = document.getElementById("ExpCompany");
  if (!input || !isVisible(input)) {
    const add = form.querySelector<HTMLElement>("#lnkIncludeExperience");
    if (
      !add ||
      !isVisible(add) ||
      (add instanceof HTMLButtonElement && add.type === "submit")
    )
      return;
    add.click();
    for (let attempt = 0; attempt < 20; attempt++) {
      input = document.getElementById("ExpCompany");
      if (input && isVisible(input)) break;
      await pause();
    }
  }
  if (
    !(input instanceof HTMLInputElement) ||
    input.value.trim() ||
    input.disabled ||
    input.readOnly ||
    !isVisible(input)
  )
    return;
  setNativeValue(input, organization);
  const checkbox = document.getElementById("ExpCurrentlyWorking");
  if (
    checkbox instanceof HTMLInputElement &&
    checkbox.type === "checkbox" &&
    checkbox.checked !== current &&
    !checkbox.disabled
  ) {
    const label = [...(checkbox.labels ?? [])].find(isVisible);
    (label ?? checkbox).click();
  }
  return input.value === organization;
}

export async function includePandapeExperience() {
  if (!location.hostname.endsWith(".pandape.infojobs.com.br")) return false;
  const button = document.getElementById("btnIncludeExperience");
  const company = document.getElementById("ExpCompany");
  const job = document.getElementById("ExpJob");
  if (
    !(button instanceof HTMLElement) ||
    !isVisible(button) ||
    !(company instanceof HTMLInputElement) ||
    !company.value.trim() ||
    !(job instanceof HTMLInputElement) ||
    !job.value.trim() ||
    (button instanceof HTMLButtonElement && button.type === "submit")
  )
    return false;
  button.click();
  for (let attempt = 0; attempt < 20; attempt++) {
    if (!isVisible(company)) return true;
    await pause();
  }
  return false;
}

export async function addPandapeEnglish(level: string) {
  if (!location.hostname.endsWith(".pandape.infojobs.com.br")) return false;
  const add = document.getElementById("lnkIncludeLanguage");
  if (!add) return false;
  const panel = add.closest("li");
  if (!panel || /ingles intermediario/.test(normalizeText(panel.innerText)))
    return false;
  if (
    !isVisible(document.getElementById("Language") ?? add) ||
    !document.getElementById("Language")
  ) {
    if (
      !isVisible(add) ||
      (add instanceof HTMLButtonElement && add.type === "submit")
    )
      return false;
    add.click();
    await pause();
  }
  const fields = selectionFields();
  const language = fields.find((field) => field.root.id === "Language");
  const proficiency = fields.find((field) => field.root.id === "LanguageLevel");
  if (!language || !proficiency) return false;
  const synonyms: AppState["synonyms"] = { "pt-BR": {}, en: {} };
  for (const [field, value] of [
    [language, "Inglês"],
    [proficiency, level],
  ] as const) {
    const result = await writeSelection(field, [value], synonyms, true);
    if (result.status !== "filled") return false;
  }
  const save = document.getElementById("btnIncludeLanguage");
  if (
    !save ||
    !isVisible(save) ||
    (save instanceof HTMLButtonElement && save.type === "submit")
  )
    return false;
  save.click();
  await pause();
  return !isVisible(language.root);
}

export async function addPandapeSkills(skills: string[]) {
  if (!location.hostname.endsWith(".pandape.infojobs.com.br")) return;
  const input = document.getElementById("SearchSkills");
  if (
    !(input instanceof HTMLInputElement) ||
    input.value.trim() ||
    !isVisible(input)
  )
    return;
  const panel = input.closest("li");
  const group = panel;
  if (!panel || !group) return;
  const button = [
    ...group.querySelectorAll<HTMLElement>(
      'button,[role="button"],a,input[type=button],span',
    ),
  ].find(
    (node) =>
      normalizeText(
        node instanceof HTMLInputElement
          ? node.value
          : (node.textContent ?? ""),
      ) === "incluir" && isVisible(node),
  );
  if (
    !button ||
    (button instanceof HTMLButtonElement && button.type === "submit") ||
    (button instanceof HTMLAnchorElement &&
      !["#", "javascript:void(0);"].includes(button.getAttribute("href") ?? ""))
  )
    return;
  for (const skill of skills.slice(0, 30)) {
    if (input.maxLength >= 0 && skill.length > input.maxLength) continue;
    if (normalizeText(panel.innerText).includes(normalizeText(skill))) continue;
    setNativeValue(input, skill);
    await pause();
    button.click();
    await pause();
    if (input.value.trim()) {
      setNativeValue(input, "");
      break;
    }
  }
}
