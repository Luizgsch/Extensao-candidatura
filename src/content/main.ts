import { addPandapeTraining } from "./context/pandape";
import { addPandapeEnglish, addPandapeSkills } from "./context/pandape";
import { preparePandape, includePandapeExperience } from "./context/pandape";
import { vacancyContext } from "./context/vacancy";
import { startTeaching } from "./teaching/picker";
import {
  selectionFields,
  selectionDescriptor,
} from "./controls/selection-fields";
import { fillSelections } from "./filling/selections";
import { beginUndoOperation, endUndoOperation } from "./undo/history";
import { watchDynamicFields, hasDynamicChanges } from "./observer/dynamic";
import type { AppState } from "../shared/types";
import { inspectPage } from "./detector/inventory";
import { planPersonalFields, fillPersonalFields } from "./filling/personal";
import { planRuleFields } from "./context/fields";
import {
  suggestionPlan,
  applySuggestion,
  clearSuggestions,
} from "./filling/suggestions";
import { hasUndo, undoLast } from "./undo/history";
import type { FillReport } from "../shared/filling";
import type { RuleResolution } from "../core/matching/rules";
import type { AnswerValue } from "../shared/types";
declare global {
  interface Window {
    __candidaturasBridgeInstalled?: boolean;
  }
}
if (!window.__candidaturasBridgeInstalled) {
  window.__candidaturasBridgeInstalled = true;
  let report: FillReport | undefined;
  let queue = Promise.resolve();
  chrome.runtime.onMessage.addListener(
    (message: unknown, sender, sendResponse) => {
      if (
        sender.id !== chrome.runtime.id ||
        typeof message !== "object" ||
        message === null ||
        !("type" in message)
      )
        return false;
      if (
        message.type === "START_TEACHING" &&
        "sessionId" in message &&
        typeof message.sessionId === "string" &&
        "rules" in message &&
        Array.isArray(message.rules)
      ) {
        sendResponse(startTeaching(message.sessionId, message.rules));
        return false;
      }
      if (message.type === "GET_VACANCY_CONTEXT") {
        sendResponse(vacancyContext());
        return false;
      }
      if (message.type === "INSPECT_PAGE") {
        sendResponse(inspectPage(document));
        return false;
      }
      if (
        message.type === "PREPARE_PANDAPE" ||
        message.type === "INCLUDE_PANDAPE_EXPERIENCE"
      ) {
        const raw =
          "organizations" in message ? message.organizations : undefined;
        if (
          !Array.isArray(raw) ||
          !raw.every((item) => typeof item === "string" && item.length <= 300)
        )
          return false;
        queue = queue
          .then(async () => {
            const result =
              message.type === "INCLUDE_PANDAPE_EXPERIENCE"
                ? await includePandapeExperience()
                : await preparePandape(
                    raw[0],
                    "current" in message && message.current === true,
                  );
            sendResponse(result === true);
          })
          .catch(() => {
            sendResponse(false);
          });
        return true;
      }
      if (
        message.type === "ADD_PANDAPE_ENGLISH" &&
        "level" in message &&
        typeof message.level === "string"
      ) {
        const level = message.level;
        queue = queue
          .then(async () => {
            sendResponse(await addPandapeEnglish(level));
          })
          .catch(() => {
            sendResponse(false);
          });
        return true;
      }
      if (
        message.type === "ADD_PANDAPE_SKILLS" &&
        "skills" in message &&
        Array.isArray(message.skills)
      ) {
        const skills = message.skills.filter(
          (skill): skill is string =>
            typeof skill === "string" &&
            skill.length > 0 &&
            skill.length <= 250,
        );
        queue = queue
          .then(async () => {
            await addPandapeSkills(skills);
            sendResponse(true);
          })
          .catch(() => {
            sendResponse(false);
          });
        return true;
      }
      if (
        message.type === "ADD_PANDAPE_TRAINING" &&
        "item" in message &&
        typeof message.item === "object" &&
        message.item !== null
      ) {
        const item = message.item as Parameters<typeof addPandapeTraining>[0];
        if (
          typeof item.course !== "string" ||
          typeof item.institution !== "string" ||
          typeof item.certificate !== "boolean"
        )
          return false;
        queue = queue
          .then(async () => {
            sendResponse(await addPandapeTraining(item));
          })
          .catch(() => {
            sendResponse(false);
          });
        return true;
      }
      if (message.type === "PLAN_PERSONAL_FIELDS") {
        sendResponse(planPersonalFields());
        return false;
      }
      if (message.type === "PLAN_RULE_FIELDS") {
        sendResponse([
          ...planRuleFields(),
          ...selectionFields().map(selectionDescriptor),
        ]);
        return false;
      }
      if (message.type === "GET_PAGE_SESSION") {
        sendResponse({
          ...(report ? { report } : {}),
          undoAvailable: hasUndo(),
          dynamicChanges: hasDynamicChanges(),
        });
        return false;
      }
      if (
        message.type === "GET_SUGGESTION_PLAN" &&
        "suggestionId" in message &&
        typeof message.suggestionId === "string"
      ) {
        sendResponse(suggestionPlan(message.suggestionId) ?? null);
        return false;
      }
      if (
        ![
          "FILL_PERSONAL_FIELDS",
          "UNDO_PERSONAL_FIELDS",
          "APPLY_SUGGESTION",
        ].includes(String(message.type))
      )
        return false;
      queue = queue
        .then(async () => {
          if (message.type === "UNDO_PERSONAL_FIELDS") {
            const result = await undoLast();
            clearSuggestions();
            report = undefined;
            sendResponse({ undo: result });
            return;
          }
          if (message.type === "APPLY_SUGGESTION") {
            if (
              !("suggestionId" in message) ||
              typeof message.suggestionId !== "string" ||
              !("resolution" in message)
            ) {
              sendResponse({ ok: false, error: "Sugestão inválida." });
              return;
            }
            const id = message.suggestionId;
            const applied = await applySuggestion(
              id,
              message.resolution as RuleResolution,
            );
            if (!applied.ok) {
              sendResponse(applied);
              return;
            }
            const item = report?.items.find((item) => item.suggestionId === id);
            if (report && item) {
              report.review--;
              item.status = applied.result.status;
              item.reason = applied.result.reason;
              delete item.suggestionId;
              delete item.suggestionPreview;
              report[item.status]++;
              report.undoAvailable = hasUndo();
            }
            sendResponse({ ok: true, ...(report ? { report } : {}) });
            return;
          }
          if (
            !("candidate" in message) ||
            typeof message.candidate !== "object" ||
            message.candidate === null ||
            !("minimum" in message) ||
            typeof message.minimum !== "number" ||
            !("preserveExisting" in message) ||
            typeof message.preserveExisting !== "boolean" ||
            !("resolutions" in message) ||
            !Array.isArray(message.resolutions) ||
            !("synonyms" in message) ||
            typeof message.synonyms !== "object" ||
            message.synonyms === null
          ) {
            sendResponse({ error: "Mensagem de preenchimento inválida." });
            return;
          }
          watchDynamicFields();
          beginUndoOperation();
          try {
            report = await fillPersonalFields(
              message.candidate as Record<string, AnswerValue>,
              message.minimum,
              message.preserveExisting,
              message.resolutions as RuleResolution[],
            );
            await fillSelections(
              report,
              message.resolutions as RuleResolution[],
              message.synonyms as AppState["synonyms"],
              message.preserveExisting,
            );
          } finally {
            endUndoOperation();
          }
          report.undoAvailable = hasUndo();
          report.dynamicChanges = hasDynamicChanges();
          sendResponse({ report });
        })
        .catch(() =>
          sendResponse({
            error:
              "Falha ao atualizar campos. Revise a página antes de continuar.",
          }),
        );
      return true;
    },
  );
}
