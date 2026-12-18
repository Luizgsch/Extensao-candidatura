import { findOption } from "../../core/matching/options";
import { manualReason, selfDeclaration } from "../../core/matching/manual";
import {
  selectionFields,
  selectionOptions,
  pandapeDependent,
  selectionDescriptor,
  labelFor,
} from "../controls/selection-fields";
import { writeSelection } from "../controls/selection-write";
import { highlight } from "../controls/native";
import { remember, type UndoEntry } from "../undo/history";
import type { FillReport, FieldOutcome } from "../../shared/filling";
import type { RuleResolution } from "../../core/matching/rules";
import type { AppState } from "../../shared/types";
export async function fillSelections(
  report: FillReport,
  resolutions: RuleResolution[],
  synonyms: AppState["synonyms"],
  preserveExisting: boolean,
) {
  const entries: UndoEntry[] = [];
  for (const field of selectionFields()) {
    report.found++;
    if (
      !field.members.some(
        (e) =>
          e.matches(":disabled") || e.getAttribute("aria-disabled") === "true",
      )
    )
      report.editable++;
    const descriptor = selectionDescriptor(field),
      resolution = resolutions.find((r) => r.fieldId === field.id);
    const item: FieldOutcome = {
      label: field.question,
      status: "review",
      reason: "Seleção sem correspondência confiável.",
    };
    if (resolution?.ruleId || resolution?.selectionValues) report.recognized++;
    if (resolution?.ruleName) item.ruleName = resolution.ruleName;
    if (resolution) item.score = resolution.score;
    const labels =
      field.question +
      " " +
      field.members
        .filter((member) => !(member instanceof HTMLSelectElement))
        .map(labelFor)
        .join(" ");
    const manual = manualReason(labels);
    if (descriptor.mappingFingerprint?.section)
      item.section = descriptor.mappingFingerprint.section.slice(0, 180);
    if (manual) {
      item.reason = manual;
    } else if (!resolution) {
      item.status = "unknown";
      item.reason = "Resposta não cadastrada ou pergunta não reconhecida.";
    } else if (resolution.fingerprint !== descriptor.fingerprint) {
      item.reason =
        "As opções mudaram. Clique em Preencher página novamente para preencher o campo dependente.";
    } else if (
      selfDeclaration(labels) &&
      !resolution.ruleId?.startsWith("application-") &&
      !["checkbox", "aria-checkbox"].includes(field.kind)
    ) {
      item.reason = resolution.selectionValues?.length
        ? "Revise no site. Opção cadastrada: " +
          resolution.selectionValues.join(", ")
        : "Autodeclaração: revise no site.";
    } else if (
      resolution.decision === "skip" ||
      resolution.decision === "suggest" ||
      !resolution.selectionValues
    ) {
      item.reason =
        resolution.decision === "suggest"
          ? "Revise no site. Opção cadastrada: " +
            (resolution.selectionValues?.join(", ") || "não identificada")
          : resolution.reason;
    } else {
      if (
        pandapeDependent(field) &&
        resolution.ruleId?.startsWith("application-")
      ) {
        const values = resolution.selectionValues;
        const deadline = performance.now() + 1800;
        while (
          field.root.isConnected &&
          performance.now() < deadline &&
          (field.root.matches(":disabled") ||
            !findOption(values, selectionOptions(field), synonyms))
        )
          await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (selectionDescriptor(field).fingerprint !== resolution.fingerprint) {
        item.reason = "O campo mudou durante o carregamento.";
        report.review++;
        report.items.push(item);
        continue;
      }
      const result = await writeSelection(
        field,
        resolution.selectionValues,
        synonyms,
        preserveExisting,
      );
      item.status = result.status;
      item.reason = result.reason;
      if (result.entry) entries.push(result.entry);
      if (result.status === "filled")
        highlight(
          field.root,
          resolution.decision === "fill-highlighted" ? "review" : "filled",
        );
    }
    report[item.status]++;
    report.items.push(item);
  }
  remember(entries);
}
