import { resolveApplication } from "../core/matching/application";
import { beginTeaching } from "./teaching";
import { resolveLearned } from "../core/matching/learned";
import { resolveSelection, selectionTypes } from "../core/matching/selection";
import {
  resolveRule,
  isRuleField,
  type RuleScope,
} from "../core/matching/rules";
import { createDefaultState } from "../defaults/state";
import { isPageAnalysis, type AnalysisResponse } from "../shared/messaging";
import { personalKeys } from "../core/matching/personal-fields";
import { parseState } from "../storage/schema";
import { isFillReport } from "../shared/filling";
export type TabOperation =
  | "ANALYZE_ACTIVE_TAB"
  | "FILL_ACTIVE_TAB"
  | "UNDO_ACTIVE_TAB"
  | "GET_ACTIVE_SESSION"
  | "START_TEACH_ACTIVE_TAB"
  | "APPLY_SUGGESTION_ACTIVE_TAB";
export async function actOnActiveTab(
  operation: TabOperation,
  suggestionId?: string,
): Promise<unknown> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url)
    return {
      ok: false,
      error:
        "Abra a candidatura e clique no ícone da extensão nessa aba para autorizar acesso.",
    };
  let url: URL;
  try {
    url = new URL(tab.url);
  } catch {
    return { ok: false, error: "Endereço da página inválido." };
  }
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.hostname === "chromewebstore.google.com" ||
    (url.hostname === "chrome.google.com" &&
      url.pathname.startsWith("/webstore"))
  )
    return {
      ok: false,
      error:
        "Esta página é protegida pelo navegador. Abra um site de candidatura.",
    };
  try {
    const injection = await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [0] },
      files: ["content.js"],
    });
    const send = (message: unknown) =>
      chrome.tabs.sendMessage(tab.id!, message, {
        frameId: 0,
      }) as Promise<unknown>;
    if (operation === "START_TEACH_ACTIVE_TAB")
      return beginTeaching(tab.id, tab.url, injection[0]?.documentId);
    if (operation === "ANALYZE_ACTIVE_TAB") {
      const result = await send({ type: "INSPECT_PAGE" });
      return isPageAnalysis(result)
        ? { ok: true, analysis: result }
        : { ok: false, error: "Análise inválida. Tente novamente." };
    }
    if (operation === "GET_ACTIVE_SESSION")
      return { ok: true, session: await send({ type: "GET_PAGE_SESSION" }) };
    if (operation === "UNDO_ACTIVE_TAB") {
      const result = await send({ type: "UNDO_PERSONAL_FIELDS" });
      return { ok: true, ...(result as object) };
    }

    const stored = await chrome.storage.local.get([
      "applicationState",
      "selectedProfileId",
    ]);
    const state =
      stored.applicationState === undefined
        ? createDefaultState()
        : parseState(stored.applicationState);
    const selected = state.profiles.find(
      (profile) => profile.id === stored.selectedProfileId,
    );
    const scope: RuleScope = {
      domain: url.hostname,
      ...(selected ? { profileId: selected.id } : {}),
    };
    const context = await send({ type: "GET_VACANCY_CONTEXT" });
    const raw = context as { title?: unknown; text?: unknown } | undefined;
    const vacancy = {
      pandape: url.hostname.endsWith(".pandape.infojobs.com.br"),
      title:
        typeof raw?.title === "string" ? raw.title.slice(0, 200) : undefined,
      text: typeof raw?.text === "string" ? raw.text.slice(0, 200) : undefined,
    };
    const resolve = (
      field: import("../core/matching/rules").RuleField,
      all: import("../core/matching/rules").RuleField[],
    ) => {
      const application = resolveApplication(field, state, vacancy);
      if (
        field.record ||
        application?.decision === "skip" ||
        application?.decision === "suggest"
      )
        return (
          application ?? {
            fieldId: field.fieldId,
            fingerprint: field.fingerprint,
            score: 0,
            decision: "skip" as const,
            reason:
              "Identifique o registro pelo nome da empresa ou instituição.",
          }
        );
      return (
        resolveLearned(field, state, scope, url.pathname, all) ??
        application ??
        (selectionTypes.has(field.controlType)
          ? resolveSelection(field, state, scope)
          : resolveRule(field, state, scope))
      );
    };
    if (operation === "APPLY_SUGGESTION_ACTIVE_TAB") {
      if (!suggestionId) return { ok: false, error: "Sugestão inválida." };
      const plan = await send({ type: "GET_SUGGESTION_PLAN", suggestionId });
      if (
        typeof plan !== "object" ||
        plan === null ||
        !("field" in plan) ||
        !isRuleField(plan.field) ||
        !("ruleId" in plan) ||
        typeof plan.ruleId !== "string"
      )
        return {
          ok: false,
          error: "Campo alterado ou sugestão expirada. Preencha novamente.",
        };
      const all = await send({ type: "PLAN_RULE_FIELDS" });
      if (!Array.isArray(all) || all.length > 1000)
        return { ok: false, error: "Plano atualizado inválido." };
      const resolution = resolve(plan.field, all.filter(isRuleField));
      if (
        resolution.ruleId !== plan.ruleId ||
        resolution.decision === "skip" ||
        resolution.value === undefined
      )
        return {
          ok: false,
          error:
            "Regra alterada, desativada ou ambígua. Preencha novamente antes de inserir.",
        };
      return send({ type: "APPLY_SUGGESTION", suggestionId, resolution });
    }
    let organizations: { name: string; current: boolean }[] = [];
    if (vacancy.pandape) {
      const profile = state.profiles.find(
        (item) => item.id === scope.profileId,
      );
      const records = state.experiences.filter(
        (item) => !profile || profile.experienceIds.includes(item.id),
      );
      organizations = records
        .map((item) => ({
          name: item.organization.trim(),
          current: item.current,
        }))
        .filter(({ name }) => name && name.length <= 300)
        .slice(0, 10);
      await send({ type: "PREPARE_PANDAPE", organizations: [] });
    }
    const fill = async () => {
      const keys = await send({ type: "PLAN_PERSONAL_FIELDS" }),
        questions = await send({ type: "PLAN_RULE_FIELDS" });
      if (
        !Array.isArray(keys) ||
        !keys.every(
          (key) => typeof key === "string" && personalKeys.includes(key),
        ) ||
        !Array.isArray(questions) ||
        questions.length > 1000
      )
        return {
          ok: false,
          error:
            "Plano de campos inválido ou muito grande. Nenhum dado foi enviado.",
        };
      const candidate = Object.fromEntries(
        keys
          .filter((key) => Object.hasOwn(state.candidate, key))
          .map((key) => [key, state.candidate[key]]),
      );
      const validQuestions = questions.filter(isRuleField);
      const resolutions = validQuestions.map((field) =>
        resolve(field, validQuestions),
      );
      const result = await send({
        type: "FILL_PERSONAL_FIELDS",
        candidate,
        resolutions,
        synonyms: state.synonyms,
        minimum: state.settings.confidence.automaticMinimum,
        preserveExisting: state.settings.preserveExisting,
      });
      if (
        typeof result !== "object" ||
        result === null ||
        !("report" in result) ||
        !isFillReport(result.report)
      )
        return {
          ok: false,
          error:
            "Não foi possível confirmar o preenchimento. Revise a página e tente desfazer se necessário.",
        };
      return { ok: true as const, report: result.report };
    };
    let result = await fill();
    for (const organization of organizations) {
      if (
        !result.ok ||
        !(await send({
          type: "PREPARE_PANDAPE",
          organizations: [organization.name],
          current: organization.current,
        }))
      )
        continue;
      result = await fill();
      if (
        !result.ok ||
        !(await send({ type: "INCLUDE_PANDAPE_EXPERIENCE", organizations: [] }))
      )
        break;
    }
    const english = state.candidate.englishLevel;
    if (
      result.ok &&
      vacancy.pandape &&
      english?.type === "text" &&
      english.value["pt-BR"]
    )
      await send({
        type: "ADD_PANDAPE_ENGLISH",
        level: english.value["pt-BR"],
      });
    const skills = state.candidate.skills;
    if (result.ok && vacancy.pandape && skills?.type === "multiple-choice")
      await send({ type: "ADD_PANDAPE_SKILLS", skills: skills.value });
    if (result.ok && vacancy.pandape) {
      const description = state.candidate.technicalDescription;
      const locationText = (key: "state" | "city") => {
        const answer = state.candidate[key];
        return answer?.type === "text" ? answer.value["pt-BR"] : undefined;
      };
      for (const education of state.education) {
        const certificate =
          state.candidate.technicalEducationRecord?.value === education.id;
        if (
          !certificate &&
          state.candidate.mainEducationRecord?.value !== education.id
        )
          continue;
        await send({
          type: "ADD_PANDAPE_TRAINING",
          item: {
            course: education.course,
            institution: education.institution,
            certificate,
            region: locationText("state"),
            city: locationText("city"),
            start: education.startYear + "-01",
            end: education.endYear ? education.endYear + "-12" : undefined,
            description:
              certificate && description?.type === "long-text"
                ? description.value["pt-BR"]
                : undefined,
          },
        });
      }
    }
    return result;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Dados inválidos"))
      return {
        ok: false,
        error:
          "Seus dados precisam de revisão. Abra as configurações antes de preencher.",
      };
    return {
      ok: false,
      error:
        "Não foi possível acessar a página. Clique no ícone da extensão nessa aba e tente novamente.",
    };
  }
}
export async function analyzeActiveTab(): Promise<AnalysisResponse> {
  return (await actOnActiveTab("ANALYZE_ACTIVE_TAB")) as AnalysisResponse;
}
