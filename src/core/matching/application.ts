import { normalizeText } from "../normalization";
import { manualReason } from "./manual";
import { optionMeaning, selectionValues } from "./options";
import { selectionTypes } from "./selection";
import { salaryPrompt } from "./salary-prompt";
import type { RuleField, RuleResolution } from "./rules";
import type { AnswerValue, AppState } from "../../shared/types";

const fields: Record<string, string> = {
  "primeiro nome|given name": "firstName",
  "sobrenome|surname": "lastName",
  "nome para cracha|nome de exibicao|display name": "fullName",
  "data de nascimento|data nascimento|date of birth|birth date": "birthDate",
  "idade|age": "age",
  "dia de nascimento|dia do nascimento|birth day": "birthDay",
  "mes de nascimento|mes do nascimento|birth month": "birthMonth",
  "ano de nascimento|ano do nascimento|birth year": "birthYear",
  "naturalidade|local de nascimento|place of birth": "birthplace",
  "cidade de nascimento|municipio de nascimento|birth city": "birthCity",
  "uf de nascimento|estado de nascimento|birth state": "state",
  "pais de nascimento|birth country": "country",
  "nacionalidade|nationality": "nationality",
  "estado civil|marital status": "maritalStatus",
  "filhos|tem filhos|possui filhos|do you have children": "hasChildren",
  "dependentes|tem dependentes|possui dependentes|do you have dependents":
    "hasDependents",
  "numero de filhos|quantidade de filhos|number of children": "childrenCount",
  "numero de dependentes|quantidade de dependentes|number of dependents":
    "dependentCount",
  "trabalho presencial|disponibilidade presencial|disponibilidade para trabalho presencial":
    "onsite",
  "trabalho hibrido|disponibilidade hibrida|disponibilidade para trabalho hibrido":
    "hybrid",
  "trabalho remoto|disponibilidade remota|disponibilidade para trabalho remoto":
    "remote",
  "sexo|sex": "sex",
  "identidade de genero|genero|gender identity|gender": "gender",
  "cisgenero ou transgenero|cisgenero|transgenero": "genderModality",
  "pronomes|pronouns": "pronouns",
  "raca|cor|cor ou raca|raca cor|etnia|race|ethnicity": "race",
  "orientacao sexual|sexual orientation": "orientation",
  "pessoa com deficiencia|pcd|possui deficiencia|disability": "disability",
  "telefone whatsapp|numero de whatsapp|whatsapp": "phone",
  "tem whatsapp|possui whatsapp": "hasWhatsApp",
  "canal de contato preferido|canal de preferencia|preferred contact method":
    "contactChannel",
  "ddi|country calling code": "phoneCountryCode",
  "ddd|area code": "phoneAreaCode",
  "numero local|numero sem ddd|local phone number": "localPhone",
  "bairro|neighborhood": "neighborhood",
  "logradouro|rua|street": "street",
  "numero do endereco|numero residencial|house number": "houseNumber",
  "sem numero|s n": "noHouseNumber",
  "usuario do github|github username": "githubUsername",
  "titulo profissional|titulo do curriculo|professional title|professional headline":
    "professionalTitle",
  "objetivo profissional|objetivo curto|areas de interesse|career objective":
    "professionalArea",
  "resumo|resumo profissional|sobre voce|fale sobre voce|professional summary|about you|tell us about yourself":
    "professionalSummary",
  "competencias|habilidades|skills": "skills",
  "posto desejado|cargo desejado|desired position|desired role": "desiredRole",
  "jornada desejada|jornada de trabalho desejada|preferred working hours":
    "workSchedule",
  "horas por dia|horas diarias|hours per day": "dailyHours",
  "tipo de contrato desejado|regime desejado|preferred contract type":
    "contractPreference",
  "modalidade desejada|modalidade de trabalho desejada|preferred work arrangement":
    "workModePreference",
  "disponibilidade para inicio|quando pode comecar|inicio|start availability|when can you start":
    "startAvailability",
  "data de inicio disponivel|primeira data disponivel|earliest start date":
    "availableDate",
  "disponibilidade para viajar|disponibilidade para viagens|aceita viajar|willing to travel":
    "travel",
  "frequencia de viagens|travel frequency": "travelFrequency",
  "disponibilidade para mudar de domicilio|disponibilidade para mudanca|aceita mudar de cidade|willing to relocate":
    "relocation",
  "possui cnh|tem cnh|possui carteira de motorista|drivers license":
    "hasDriverLicense",
  "categoria da cnh|tipo de carteira de motorista|categoria da carteira de motorista|drivers license category":
    "licenseCategories",
  "possui veiculo proprio|tem veiculo proprio|own vehicle": "hasVehicle",
  "veiculo proprio|tipo de veiculo|vehicle type": "vehicle",
  "autorizacao para trabalhar no brasil|possui autorizacao para trabalhar no brasil|authorized to work in brazil":
    "workAuthorization",
  "ingles|nivel de ingles|english level|leitura em ingles|escrita em ingles|conversacao em ingles":
    "englishLevel",
  "salario atual|salario atual bruto|ultimo salario|salario bruto mensal atual|current salary":
    "lastSalary",
  "beneficio mensal|valor do vale|vale mensal": "monthlyBenefit",
  "salario mais beneficios|remuneracao total mensal|total monthly compensation":
    "monthlyCompensation",
  "pretensao salarial minima|salario minimo aceitavel|pretensao minima|entre r|min salary expectation|minimum salary expectation":
    "salaryMinimum",
  "pretensao salarial maxima|pretensao maxima|e r|maximum salary expectation":
    "salaryMaximum",
  "faixa salarial desejada|faixa de pretensao salarial|desired salary range":
    "salaryRange",
};

const index = new Map(
  Object.entries(fields).flatMap(([labels, key]) =>
    labels.split("|").map((label) => [label, key] as const),
  ),
);

function findKey(question: string, section: string): string | undefined {
  if (salaryPrompt(question)) return "salaryExpectation";
  if (
    /\b(pretensao salarial|salary expectation|expected salary)\b/.test(
      question,
    ) &&
    !/\b(ciente|aceita|negociavel|liquido|net|usd|eur|anual|annual|year|hora|hour)\b/.test(
      question,
    )
  ) {
    if (/\b(minimo|minima|minimum)\b/.test(question)) return "salaryMinimum";
    if (/\b(maximo|maxima|maximum)\b/.test(question)) return "salaryMaximum";
    if (/\b(faixa|range)\b/.test(question)) return "salaryRange";
    if (
      /^(qual (e )?(a )?(sua )?|what is (your )?)?(pretensao salarial|salary expectation|expected salary)( (bruta|bruto|mensal|monthly|clt|pj|r|brl))*$/.test(
        question,
      )
    )
      return "salaryExpectation";
  }
  if (
    ["entre r", "e r"].includes(question) &&
    !section.includes("pretensao salarial")
  )
    return undefined;
  return index.get(question);
}

function recordAnswers(
  record: NonNullable<RuleField["record"]>,
  state: AppState,
): Record<string, AnswerValue> | undefined {
  const identity = normalizeText(
    record.identity.replace(/,\s*alocad[oa]\s+(?:na|no|em)\s+.+$/i, ""),
  );
  if (!identity) return undefined;
  const text = (value: string): AnswerValue => ({
    type: "single-choice",
    value,
  });
  const period = (value: string): AnswerValue =>
    text(value.slice(5) + "/" + value.slice(0, 4));
  const expand = (entries: [string, AnswerValue | undefined][]) =>
    Object.fromEntries(
      entries.flatMap(([labels, answer]) =>
        answer ? labels.split("|").map((label) => [label, answer]) : [],
      ),
    );
  const c = state.candidate;
  if (record.kind === "experience") {
    const matches = state.experiences.filter(
      (item) =>
        normalizeText(item.organization) === identity ||
        normalizeText(item.organization.split(",")[0] ?? "") === identity ||
        normalizeText(item.organization.split("–")[0] ?? "") === identity,
    );
    if (matches.length !== 1) return undefined;
    const item = matches[0]!;
    const current = { type: "boolean", value: item.current } as const;
    const latest = c.currentWorkRecord?.value === item.id;
    const hospital = c.previousWorkRecord?.value === item.id;
    return expand([
      ["cargo|funcao|job title|position", text(item.role)],
      [
        "descricao|descricao das atividades|atividades|responsabilidades|responsibilities|job description",
        { type: "long-text", value: item.fullDescription },
      ],
      ["data inicio|data de inicio|inicio|start date", period(item.startMonth)],
      [
        "data conclusao|data de conclusao|data final|fim|end date",
        item.endMonth ? period(item.endMonth) : undefined,
      ],
      [
        "trabalho aqui atualmente|emprego atual|current job|currently work here",
        current,
      ],
      [
        "salario em r opcional|salario em r|salario|salary",
        latest ? c.lastSalary : undefined,
      ],
      [
        "area|department",
        latest ? c.currentWorkArea : hospital ? c.previousWorkArea : undefined,
      ],
      [
        "especializacao|specialization",
        latest
          ? c.currentWorkSpecialty
          : hospital
            ? c.previousWorkSpecialty
            : undefined,
      ],
      ["senioridade|seniority", latest ? c.currentWorkSeniority : undefined],
      [
        "nivel de suporte|support level",
        latest ? c.currentSupportLevel : undefined,
      ],
      [
        "nivel tecnico|classificacao do cargo",
        latest
          ? c.currentWorkClassification
          : hospital
            ? c.previousWorkClassification
            : undefined,
      ],
      [
        "nivel hierarquico",
        latest
          ? c.currentWorkHierarchy
          : hospital
            ? c.previousWorkClassification
            : undefined,
      ],
      ["cliente|client", latest ? c.currentWorkClient : undefined],
      [
        "modalidade de trabalho|work arrangement",
        latest ? c.currentWorkMode : undefined,
      ],
      [
        "motivo da saida|reason for leaving",
        hospital ? c.previousWorkDeparture : undefined,
      ],
      ["pais|country", latest || hospital ? c.country : undefined],
      ["estado|uf|state", latest || hospital ? c.state : undefined],
      ["cidade|city", latest || hospital ? c.city : undefined],
    ]);
  }
  const matches = state.education.filter(
    (item) => normalizeText(item.institution) === identity,
  );
  if (matches.length !== 1) return undefined;
  const item = matches[0]!;
  const main = c.mainEducationRecord?.value === item.id;
  const technical = c.technicalEducationRecord?.value === item.id;
  return expand([
    ["curso|nome do curso|course|field of study", text(item.course)],
    ["turno|shift", item.shift ? text(item.shift) : undefined],
    ["modalidade|study mode", item.modality ? text(item.modality) : undefined],
    [
      "semestre|semester",
      item.semester ? { type: "number", value: item.semester } : undefined,
    ],
    ["ano de inicio|start year", { type: "number", value: item.startYear }],
    [
      "ano de conclusao|graduation year",
      item.endYear ? { type: "number", value: item.endYear } : undefined,
    ],
    ["inicio|data de inicio|start date", main ? c.educationStart : undefined],
    [
      "previsao de conclusao|previsao de formatura|expected graduation",
      main ? c.educationExpectedEnd : undefined,
    ],
    ["data de conclusao|end date", technical ? c.technicalEnd : undefined],
    ["campus", main ? c.educationCampus : undefined],
    ["nivel|escolaridade|education level", main ? c.educationLevel : undefined],
    ["grau|diploma|degree", main ? c.educationDegree : undefined],
    [
      "situacao|status",
      main ? c.educationStatus : technical ? c.technicalStatus : undefined,
    ],
    ["duracao|duration", technical ? c.technicalDuration : undefined],
    ["descricao|description", technical ? c.technicalDescription : undefined],
    ["pais|country", main ? c.country : undefined],
    ["estado|uf|state", main ? c.state : undefined],
    ["cidade|city", main ? c.city : undefined],
  ]);
}
export function resolveApplication(
  field: RuleField,
  state: AppState,
  vacancy?: {
    title?: string | undefined;
    text?: string | undefined;
    pandape?: boolean;
  },
): RuleResolution | undefined {
  const question = normalizeText(
    field.question.replace(/^\s*\d+[.):-]\s*/, ""),
  ).replace(/ (obrigatorio|obrigatoria|required)$/, "");
  const section = normalizeText(field.mappingFingerprint?.section ?? "");
  const base = {
    fieldId: field.fieldId,
    fingerprint: field.fingerprint,
    score: 98,
  };
  const manual = manualReason(question);
  if (manual) return { ...base, decision: "skip", reason: manual };
  const candidate = state.candidate;
  const record = field.record ? recordAnswers(field.record, state) : undefined;
  const key = field.record
    ? question
    : salaryPrompt(field.question)
      ? "salaryExpectation"
      : findKey(question, section);
  if (!key) return undefined;
  let answer: AnswerValue | undefined = field.record
    ? record && Object.hasOwn(record, key)
      ? record[key]
      : undefined
    : Object.hasOwn(candidate, key)
      ? candidate[key]
      : undefined;
  const now = new Date();
  const localDate = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
  if (candidate.birthDate?.type === "date") {
    const part = { birthDay: 2, birthMonth: 1, birthYear: 0 }[
      key as "birthDay" | "birthMonth" | "birthYear"
    ];
    if (part !== undefined) {
      const value = Number(candidate.birthDate.value.split("-")[part]);
      answer = { type: "number", value };
    }
  }
  if (key === "age" && candidate.birthDate?.type === "date") {
    const birth = candidate.birthDate.value;
    const value =
      now.getFullYear() -
      Number(birth.slice(0, 4)) -
      Number(localDate.slice(5) < birth.slice(5));
    if (value >= 0) answer = { type: "number", value };
  }
  if (
    key === "availableDate" &&
    candidate.startAvailability?.type === "text" &&
    normalizeText(candidate.startAvailability.value["pt-BR"] ?? "") ===
      "imediato"
  )
    answer = { type: "date", value: localDate };
  if (
    key === "salaryExpectation" &&
    /\b(junior|jr)\b/.test(normalizeText(vacancy?.title ?? ""))
  )
    answer = candidate.salaryJunior ?? answer;
  if (
    key === "desiredRole" &&
    vacancy?.title &&
    candidate.professionalArea?.type === "text" &&
    /infraestrutura|suporte|field service/.test(
      normalizeText(candidate.professionalArea.value["pt-BR"] ?? ""),
    ) &&
    /^(analista de ti|(?:analista|tecnico|assistente|auxiliar) (?:de )?(?:suporte|infraestrutura)|(?:tecnico|assistente|auxiliar) (?:de |em )?ti|field service)\b/.test(
      normalizeText(vacancy.title),
    )
  )
    answer = { type: "single-choice", value: vacancy.title };
  if (
    key === "workModePreference" &&
    field.language === "en" &&
    answer?.type === "multiple-choice"
  ) {
    const translations = new Map([
      ["presencial", "On-site"],
      ["hibrido", "Hybrid"],
      ["remoto", "Remote"],
    ]);
    answer = {
      ...answer,
      value: answer.value.map(
        (mode) => translations.get(normalizeText(mode)) ?? mode,
      ),
    };
  }
  if (
    key === "gender" &&
    answer?.type === "text" &&
    normalizeText(answer.value["pt-BR"] ?? "") === "homem cisgenero" &&
    field.options?.some(
      (option) =>
        !option.disabled &&
        optionMeaning(option.label, state.synonyms) === "homem",
    ) &&
    !field.options.some(
      (option) =>
        !option.disabled &&
        optionMeaning(option.label, state.synonyms) === "homem cisgenero",
    )
  )
    answer = { type: "single-choice", value: "Homem" };
  if (
    key === "professionalSummary" &&
    candidate.professionalSummaryShort?.type === "long-text" &&
    field.maxLength !== undefined &&
    answer?.type === "long-text" &&
    (answer.value[field.language]?.length ?? 0) > field.maxLength
  )
    answer = candidate.professionalSummaryShort;
  if (!answer) return undefined;

  const selection = selectionTypes.has(field.controlType);
  const multiple = ["select-multiple", "checkbox-group"].includes(
    field.controlType,
  );
  let values = selectionValues(answer, field.language);
  if (
    key === "gender" &&
    values?.some((value) => normalizeText(value) === "homem cisgenero") &&
    field.options?.some(
      (option) => normalizeText(option.label) === "cisgenero",
    ) &&
    !field.options.some(
      (option) => normalizeText(option.label) === "homem cisgenero",
    )
  )
    values = ["Cisgênero"];
  if (
    key === "race" &&
    values?.some((value) => normalizeText(value) === "preto") &&
    field.options?.some((option) => normalizeText(option.label) === "preta") &&
    !field.options.some((option) => normalizeText(option.label) === "preto")
  )
    values = ["Preta"];

  if (answer.type === "number" && ["birthDay", "birthMonth"].includes(key)) {
    const monthName =
      key === "birthMonth"
        ? new Intl.DateTimeFormat(field.language, {
            month: "long",
            timeZone: "UTC",
          }).format(new Date(Date.UTC(2000, answer.value - 1, 1)))
        : undefined;
    const variants = [
      String(answer.value),
      String(answer.value).padStart(2, "0"),
      monthName,
    ].filter(Boolean);
    const matched = field.options?.filter(
      (option) =>
        option.value &&
        !option.disabled &&
        variants.some(
          (variant) => normalizeText(variant!) === normalizeText(option.label),
        ),
    );
    if (matched?.length === 1) values = [matched[0]!.label];
  }
  if (
    key === "vehicle" &&
    ["checkbox", "aria-checkbox"].includes(field.controlType)
  )
    values = ["Sim"];
  if (
    key === "vehicle" &&
    field.options?.length &&
    field.options.every(
      (option) =>
        !option.value ||
        ["yes", "no"].includes(optionMeaning(option.label, state.synonyms)),
    )
  )
    values = ["Sim"];
  if (answer.type === "multiple-choice" && selection && !multiple) {
    if (
      key === "licenseCategories" &&
      answer.value.length === 2 &&
      ["A", "B"].every((item) => answer.value.includes(item))
    )
      values = ["AB"];
    if (key === "workModePreference")
      values = [field.language === "en" ? "No preference" : "Indiferente"];
    if (key === "contractPreference") {
      const stated = [
        ...new Set(
          normalizeText(vacancy?.text ?? "").match(/\b(clt|pj)\b/g) ?? [],
        ),
      ];
      values =
        stated.length === 1 &&
        answer.value.some((value) => normalizeText(value) === stated[0])
          ? stated.map((value) => value.toUpperCase())
          : undefined;
    }
  }

  let value: string | undefined;
  if (
    selection &&
    answer.type === "salary" &&
    answer.currency === "BRL" &&
    answer.period === "month"
  ) {
    values = [String(answer.value)];
    const match = field.options?.filter(
      (option) =>
        option.value &&
        !option.disabled &&
        [
          String(answer.value),
          answer.value.toLocaleString("pt-BR"),
          answer.value.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          }),
        ].some((form) => normalizeText(form) === normalizeText(option.label)),
    );
    if (match?.length === 1) values = [match[0]!.label];
  }
  if (selection) value = values?.join(", ");
  else if (answer.type === "text" || answer.type === "long-text")
    value = answer.value[field.language];
  else if (answer.type === "boolean" || answer.type === "multiple-choice")
    value = values?.join(", ");
  else if (answer.type === "salary") {
    if (
      answer.currency === "BRL" &&
      answer.period === "month" &&
      !/\b(usd|eur|gbp|cad|liquido|anual|annual|yearly|hourly)\b/.test(question)
    )
      value = String(answer.value);
  } else value = String(answer.value);

  const partialDate = Boolean(
    field.record && value && /^\d{2}\/\d{4}$/.test(value),
  );
  const explicitConvention =
    partialDate &&
    (field.controlType === "date" ||
      (field.controlType === "text" && vacancy?.pandape === true)) &&
    /^(inicio|data inicio|data de inicio|start date|data conclusao|data de conclusao|data final|fim|end date|previsao de conclusao|previsao de formatura|expected graduation)$/.test(
      question,
    );
  if (explicitConvention && value) {
    const [month, year] = value.split("/");
    const start = /inicio|start/.test(question);
    const day = start
      ? "01"
      : String(new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate());
    value =
      field.controlType === "date"
        ? year + "-" + month + "-" + day
        : day + "/" + month + "/" + year;
  }
  if (
    key === "birthDate" &&
    answer.type === "date" &&
    field.controlType === "text" &&
    field.language === "pt-BR"
  )
    value = answer.value.split("-").reverse().join("/");
  if (field.controlType === "month")
    value =
      value && /^\d{2}\/\d{4}$/.test(value)
        ? value.split("/").reverse().join("-")
        : undefined;
  if (
    (field.controlType === "number" &&
      !["number", "salary"].includes(answer.type)) ||
    (field.controlType === "date" &&
      answer.type !== "date" &&
      !explicitConvention) ||
    (field.controlType === "email" && answer.type !== "email") ||
    (field.controlType === "url" && answer.type !== "url") ||
    (field.controlType === "tel" &&
      !["phoneCountryCode", "phoneAreaCode", "localPhone", "phone"].includes(
        key,
      ))
  )
    value = undefined;

  const suggestion =
    (explicitConvention && !vacancy?.pandape) ||
    (partialDate && !explicitConvention && field.controlType === "text");

  return {
    ...base,
    ruleId: "application-" + (field.record ? "record" : key),
    ...(value ? { value } : {}),
    ...(selection && values ? { selectionValues: values } : {}),
    decision:
      !value || state.settings.confidence.automaticMinimum > base.score
        ? "skip"
        : suggestion
          ? "suggest"
          : "fill",
    reason: explicitConvention
      ? "Dia exato desconhecido. Revise a data sugerida antes de inserir."
      : value
        ? suggestion
          ? "Resposta do perfil. Revise antes de inserir."
          : "Resposta do perfil."
        : "Revise as opções: o formato exige uma escolha ou um valor que o perfil não confirma.",
  };
}
