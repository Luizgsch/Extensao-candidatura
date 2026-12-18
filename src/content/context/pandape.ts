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
