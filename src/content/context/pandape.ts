import { normalizeText } from "../../core/normalization";
import { isVisible } from "../controls/visibility";
import { setNativeValue } from "../controls/native";

const sections =
  /^(informacoes pessoais|perfil profissional|experiencia profissional|formacao academica|cursos e certificacoes|idiomas|competencias|pretensao salarial|informacoes complementares|diversidade)( obrigatorio| \d+)?$/;
const pause = () => new Promise((resolve) => setTimeout(resolve, 80));

export async function preparePandape(organizations: string[]) {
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
  const companies = () => [
    ...form.querySelectorAll<HTMLInputElement>(
      'input[id^="Experiences_"][id$="__Company"]',
    ),
  ];
  if (companies().some((input) => input.value.trim()) || !organizations.length)
    return;
  const add = form.querySelector<HTMLElement>("#lnkIncludeExperience");
  if (
    !add ||
    !isVisible(add) ||
    (add instanceof HTMLButtonElement && add.type === "submit")
  )
    return;
  for (const organization of organizations.slice(0, 10)) {
    const before = new Set(companies());
    const empty = companies().find(
      (input) =>
        !input.value.trim() &&
        !input.disabled &&
        !input.readOnly &&
        isVisible(input),
    );
    if (!empty) add.click();
    let created: HTMLInputElement[] = empty ? [empty] : [];
    for (let attempt = 0; attempt < 20; attempt++) {
      if (created.length) break;
      created = companies().filter((input) => !before.has(input));
      if (created.length) break;
      await pause();
    }
    const input = created[0];
    if (
      created.length !== 1 ||
      !input ||
      input.value ||
      input.disabled ||
      input.readOnly ||
      !isVisible(input)
    )
      break;
    setNativeValue(input, organization);
    if (input.value !== organization) break;
  }
}
