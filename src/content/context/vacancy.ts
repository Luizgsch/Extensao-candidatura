export function vacancyContext(): {
  title?: string | undefined;
  text?: string | undefined;
} {
  const headings = [...document.querySelectorAll("main h1, h1")];
  const title =
    headings.length === 1 ? headings[0]?.textContent?.trim() : undefined;
  // Only explicitly labelled vacancy metadata may influence contract choice.
  const metadata = [...document.querySelectorAll("main dt")].find(
    (node) =>
      /^(tipo de contrato|regime de contratacao|employment type)$/i.test(
        (node.textContent ?? "").normalize("NFD").replace(/\p{M}/gu, "").trim(),
      ) && node.nextElementSibling?.tagName === "DD",
  );
  return {
    title: title?.slice(0, 200),
    text: metadata?.nextElementSibling?.textContent?.trim().slice(0, 200),
  };
}
