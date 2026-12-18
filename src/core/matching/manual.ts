import { normalizeText } from "../normalization";

export function manualReason(label: string): string | undefined {
  const q = normalizeText(label);
  if (
    /\b(cpf|rg|ctps|pis|pasep|passaporte|passport|orgao emissor|orgao expedidor|numero (da |de )?(cnh|documento)|validade (da |de )cnh)\b/.test(
      q,
    )
  )
    return "Documento: preencha manualmente.";
  if (
    /\b(termos|privacidade|consentimento|consent|privacy policy|terms of|aceite|assinatura|signature|declaro|declaracao|newsletter|marketing|autorizo|autorizacao para (uso|tratamento)|as informacoes fornecidas sao verdadeiras|i agree|i declare)\b/.test(
      q,
    )
  )
    return "Consentimento ou declaração: revise e decida no site.";
  if (
    /\b(referencia profissional|contato de emergencia|emergency contact|alternative email|telefone alternativo|email alternativo|skype|coeficiente|matricula)\b/.test(
      q,
    )
  )
    return "Este campo precisa de informação específica.";
  return undefined;
}

export function selfDeclaration(label: string): boolean {
  return /\b(sexo|sex|genero|gender|cisgenero|pronomes|pronouns|raca|race|etnia|ethnicity|cor da pele|orientacao sexual|sexual orientation|pcd|deficiencia|disability)\b/.test(
    normalizeText(label),
  );
}
