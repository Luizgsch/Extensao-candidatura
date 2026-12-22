export function pandapeLabel(element: Element): string | undefined {
  if (!location.hostname.endsWith(".pandape.infojobs.com.br")) return undefined;
  const labels: Record<string, string> = {
    Children: "Tem filhos",
    MaritalStatus: "Estado civil",
    Nationality: "Nacionalidade",
    ExpCompany: "Empresa",
    ExpJob: "Cargo",
    ExpSalary: "Salário em R$",
    ExpBeginDate: "Data início",
    ExpEndDate: "Data conclusão",
    ExpCurrentlyWorking: "Trabalho aqui atualmente",
    ExpDescription: "Descrição das atividades",
    Name: "Primeiro nome",
    Surname: "Sobrenome",
    Language: "Idioma",
    LanguageLevel: "Proficiência",
    GenderIdentity: "Identidade de gênero",
    SexualOrientation: "Orientação sexual",
    Race: "Raça/cor",
    Sex: "Sexo",
    CPF: "CPF",
    AddressNumber: "Número do endereço",
    Summary: "Resumo profissional",
    Job: "Título profissional",
    PreferredJob: "Posto desejado",
    SalaryMin: "Pretensão salarial mínima",
    SalaryMax: "Pretensão salarial máxima",
    WorkingHour: "Jornada desejada",
    ContractWorkTypes: "Tipo de contrato desejado",
    Travel: "Disponibilidade para viajar",
    ChangeResidence: "Disponibilidade para mudar de domicílio",
  };
  const patterns: [RegExp, string][] = [
    [/^Experiences_.+__Company$/, "Empresa"],
    [/^Experiences_.+__Job$/, "Cargo"],
    [/^Experiences_.+__Salary$/, "Salário em R$"],
    [/^Experiences_.+__BeginDate$/, "Data início"],
    [/^Experiences_.+__EndDate$/, "Data conclusão"],
    [/^Experiences_.+__CurrentlyWorking$/, "Trabalho aqui atualmente"],
    [/^Studies_.+__Center$/, "Instituição"],
    [/^IdCategory1_/, "Área"],
    [/^IdCategory2_/, "Especialização"],
    [/^IdManagerialLevel_/, "Nível hierárquico"],
    [/^IdLocation1_/, "País"],
    [/^IdLocation2_/, "Estado"],
    [/^IdLocation3_/, "Cidade"],
  ];
  return Object.hasOwn(labels, element.id)
    ? labels[element.id]
    : patterns.find(([pattern]) => pattern.test(element.id))?.[1];
}
import { learnedFingerprint } from "./learned-target";
import { normalizeText } from "../../core/normalization";
import {
  isBlockedSignals,
  type PersonalSignals,
} from "../../core/matching/personal-fields";
import type { Language } from "../../shared/types";
import type { RuleField } from "../../core/matching/rules";
import { isSimpleControl, type NativeTextControl } from "../controls/native";
import { visibleNativeControls } from "../detector/inventory";
const ids = new WeakMap<Element, string>();
const elements = new Map<string, NativeTextControl>();
let serial = 0;
export function signals(element: NativeTextControl): PersonalSignals {
  const aria = element
    .getAttribute("aria-labelledby")
    ?.split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ");
  let label = (
    aria ||
    element.getAttribute("aria-label") ||
    [...(element.labels ?? [])]
      .map((label) => label.textContent ?? "")
      .join(" ")
  ).trim();
  if (!label) {
    let parent = element.parentElement;
    for (
      let depth = 0;
      parent && depth < 3 && !["BODY", "HTML", "FORM"].includes(parent.tagName);
      depth++, parent = parent.parentElement
    ) {
      if (parent.querySelectorAll("input,textarea,select").length !== 1) break;
      const clone = parent.cloneNode(true) as HTMLElement;
      clone
        .querySelectorAll("input,textarea,select,button,output,script,style")
        .forEach((node) => node.remove());
      const nearby = clone.textContent?.trim() ?? "";
      if (nearby) {
        label = nearby;
        break;
      }
    }
  }
  if (
    /^(nome|name)$/i.test(label) &&
    [...(element.form ?? document).querySelectorAll("input")].some(
      (other) =>
        other !== element &&
        (other.autocomplete === "family-name" ||
          [...(other.labels ?? [])].some((item) =>
            /^(sobrenome|last name|surname)\s*\*?$/i.test(
              item.textContent?.trim() ?? "",
            ),
          )),
    )
  )
    label = "Primeiro nome";
  return {
    label: pandapeLabel(element) ?? label.slice(0, 2000),
    autocomplete: element.autocomplete,
    name: element.name,
    id: element.id,
    placeholder: element.placeholder,
  };
}
export function foreignContext(element: Element): boolean {
  const fieldset = element.closest("fieldset"),
    section = element.closest('section,[role="group"]');
  const heading = [
    fieldset?.querySelector("legend")?.textContent,
    section?.getAttribute("aria-label"),
    section?.querySelector("h1,h2,h3,h4")?.textContent,
  ]
    .filter(Boolean)
    .join(" ");
  return /referenc|reference|emergency contact|contato de emergencia|dados da empresa|company details|experiencia profissional|work experience|employment history|formacao academica|education history|dados da mae|dados do pai|filiacao|parent details/.test(
    normalizeText(heading),
  );
}
export function languageOf(element: Element): Language {
  return (
    element.closest("[lang]")?.getAttribute("lang") ??
    document.documentElement.lang
  )
    .toLowerCase()
    .startsWith("en")
    ? "en"
    : "pt-BR";
}
export function recordContext(element: HTMLElement): RuleField["record"] {
  const heading = learnedFingerprint(element, "").section ?? "";
  const section = normalizeText(heading);
  if (
    /referenc|reference|emergency contact|contato de emergencia|dados da empresa|company details|dados da mae|dados do pai|filiacao|parent details/.test(
      section,
    )
  )
    return undefined;
  if (pandapeLabel(element)) {
    const modalCompany = document.getElementById("ExpCompany");
    if (
      modalCompany instanceof HTMLInputElement &&
      ((element.id.startsWith("Exp") &&
        !element.id.startsWith("Experiences_")) ||
        element.closest('[role="dialog"],.modal')?.contains(modalCompany))
    )
      return {
        kind: "experience",
        identity: modalCompany.value.trim().slice(0, 300),
      };
  }
  if (pandapeLabel(element) && /^Experiences_.+__/.test(element.id)) {
    const company = document.getElementById(
      element.id.replace(/__[^_]+$/, "__Company"),
    );
    if (company instanceof HTMLInputElement)
      return {
        kind: "experience",
        identity: company.value.trim().slice(0, 300),
      };
  }
  let parent = element.parentElement;
  for (
    let depth = 0;
    parent && depth < 12 && !["BODY", "HTML", "FORM"].includes(parent.tagName);
    depth++, parent = parent.parentElement
  ) {
    const anchors = [
      ...parent.querySelectorAll<HTMLInputElement>("input"),
    ].flatMap((input) => {
      const label = normalizeText(signals(input).label).replace(
        / (obrigatorio|obrigatoria|required)$/,
        "",
      );
      const kind = /^(empresa|empregador|company|employer)$/.test(label)
        ? "experience"
        : /^(instituicao|instituicao de ensino|institution|school)$/.test(label)
          ? "education"
          : undefined;
      return kind
        ? [{ kind, identity: input.value.trim().slice(0, 300) } as const]
        : [];
    });
    if (anchors.length > 1) return undefined;
    if (
      anchors.length === 1 &&
      (Boolean(pandapeLabel(element)) ||
        parent.matches('fieldset,section,[role="group"],[role="dialog"]') ||
        /experiencia|work experience|employment history|formacao|education|certific|curso/.test(
          section,
        ))
    )
      return anchors[0];
  }
  return undefined;
}
export function describeRuleField(element: NativeTextControl): RuleField {
  let fieldId = ids.get(element);
  if (!fieldId) {
    fieldId = "rule-field-" + ++serial;
    ids.set(element, fieldId);
  }
  elements.set(fieldId, element);
  const s = signals(element),
    question =
      s.label ||
      (
        {
          "tel-country-code": "DDI",
          "tel-area-code": "DDD",
          "tel-local": "Número sem DDD",
          "tel-national": "Celular",
          "bday-day": "Dia do nascimento",
          "bday-month": "Mês do nascimento",
          "bday-year": "Ano do nascimento",
        } as Record<string, string>
      )[s.autocomplete.split(/\s+/).at(-1) ?? ""] ||
      s.placeholder ||
      s.name.replace(/([a-z])([A-Z])/g, "$1 $2") ||
      s.id;
  const controlType =
      element instanceof HTMLTextAreaElement ? "textarea" : element.type,
    language = languageOf(element);
  const record = recordContext(element);
  return {
    fieldId,
    ...(record ? { record } : {}),
    question,
    mappingFingerprint: learnedFingerprint(element, controlType),
    controlType,
    ...(element.maxLength >= 0 ? { maxLength: element.maxLength } : {}),
    language,
    fingerprint: JSON.stringify([
      s,
      controlType,
      language,
      foreignContext(element),
      record,
      element.maxLength,
    ]),
  };
}
export function elementForRule(fieldId: string): NativeTextControl | undefined {
  return elements.get(fieldId);
}
export function planRuleFields(): RuleField[] {
  elements.clear();
  return visibleNativeControls(document)
    .filter(isSimpleControl)
    .filter((element) => {
      if (
        (foreignContext(element) && !recordContext(element)) ||
        isBlockedSignals(signals(element))
      )
        return false;
      return true;
    })
    .map(describeRuleField)
    .filter((field) => field.question.length > 0);
}
