import {
  canWrite,
  setNativeValue,
  highlight,
  type NativeTextControl,
} from "../controls/native";
import type { UndoEntry } from "../undo/history";
export async function writeValue(
  element: NativeTextControl,
  value: string,
  preserveExisting: boolean,
  medium = false,
): Promise<{
  status: "filled" | "review" | "failed" | "preserved";
  reason: string;
  entry?: UndoEntry;
}> {
  if (!canWrite(element) || (preserveExisting && element.value.trim()))
    return {
      status: "preserved",
      reason: "Valor existente ou campo indisponível preservado.",
    };
  const compact = value.replace(/\D/g, "");
  const dateMask = /^\d{2}\/\d{2}\/\d{4}$/.test(value);
  const write = dateMask && element.maxLength === 8 ? compact : value;
  if (element.maxLength >= 0 && write.length > element.maxLength)
    return {
      status: "review",
      reason: "Resposta excede o tamanho aceito pelo campo.",
    };
  if (element.value === value)
    return {
      status: "preserved",
      reason: "O valor já corresponde à resposta.",
    };
  const before = element.value;
  const identifier = /^(?:\+?\d{8,13}|\d{2}\/\d{2}\/\d{4})$/.test(value);
  const digits = (input: string) => input.replace(/\D/g, "");
  let result: {
    status: "filled" | "review" | "failed" | "preserved";
    reason: string;
    entry?: UndoEntry;
  };
  try {
    setNativeValue(element, write);
    await new Promise((resolve) => setTimeout(resolve, 0));
    if (
      !element.isConnected ||
      (element.value !== write &&
        !(
          identifier &&
          /^[+0-9() ./-]+$/.test(element.value) &&
          digits(element.value) === digits(value)
        ))
    )
      result = {
        status: "failed",
        reason: "O site não manteve o valor. Revise manualmente.",
      };
    else if (!element.validity.valid) {
      setNativeValue(element, before);
      result = {
        status: "review",
        reason: "Resposta rejeitada pelas restrições do campo.",
      };
      highlight(element, "review");
    } else {
      result = {
        status: "filled",
        reason: medium
          ? "Preenchido com confiança intermediária. Revise antes de enviar."
          : "Preenchido com resposta cadastrada.",
      };
      highlight(element, medium ? "review" : "filled");
    }
  } catch {
    result = {
      status: "failed",
      reason: "Não foi possível atualizar o controle.",
    };
  }
  if (element.isConnected && element.value !== before)
    result.entry = { element, before, applied: element.value };
  return result;
}
