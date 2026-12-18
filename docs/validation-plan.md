# Validação consolidada — parte 13

Por decisão do usuário, partes 8–12 são implementadas com verificações de tipos e build. Nenhum recurso novo deve ser descrito como validado em navegador antes desta etapa.

## Cobertura necessária da parte 8

- Select simples/múltiplo: opções desabilitadas, placeholders, valores existentes, sinônimos, correspondências ambíguas e respostas parcialmente indisponíveis.
- Radios e checkbox: agrupamento correto, campos sem nome, checkboxes isolados, estados mistos, consentimentos exatos e ausência de envio.
- ARIA: vínculo único, lista assíncrona, seleção confirmada, controles inicialmente vazios e componente sem restauração. Customização múltipla não suportada deve continuar manual.
- Desfazer: operações combinadas, radio controlado inicialmente vazio, React/Vue/Angular, conflitos manuais, campos removidos e opções substituídas.
- Dinâmica: formularios tardios, novas perguntas, optgroups, seletores aninhados, mudanças somente por atributos, eficiência e descarte do observador.
- Interface: 320/375/430px, teclado, foco, mensagens experimentais, contagem de grupos versus controles brutos e aviso após reabrir popup.
- Regressões: partes 1–7, backups, regras, sugestões, privacidade, Chrome e Brave reais.

Até a conclusão, seleções e observação dinâmica são experimentais. Revisões específicas e adaptações necessárias pertencem a esta validação.

## Cobertura necessária da parte 9

- Seleção de inputs, textarea, grupos e componentes ARIA; clique em label, captura de valores ausente e campos sem identificador.
- Bloqueio de senhas, autenticação, dados bancários, terceiros e frames; nenhum envio por click/Enter durante seleção na página principal.
- Esc, cancelamento, conclusão, expiração, recarga, suspensão do worker e troca/fechamento da aba; painel sem bloqueios residuais.
- Persistência, deduplicação, edição de regra/caminho, consentimento, desativação, exclusão e backups.
- Unicidade de label/name/id/seção, IDs dinâmicos, perguntas alteradas, múltiplos campos semelhantes e mapeamentos conflitantes.
- Revalidação de sugestões aprendidas, regras removidas/inativas, troca de perfil/site e conflitos de edição em outra aba.
- Teclado, foco, Shadow DOM, acessibilidade e telas pequenas. Fluxo completo no Chrome e Brave reais.

## Complemento pessoal

- Botão disponível apenas na variante privada; nenhum dado pessoal embutido no JavaScript ou no build público.
- Carregar todas as coleções pessoais, confirmar atualizações, manter preferências/mapeamentos e não duplicar IDs em cliques repetidos.
- Preservar tipos, traduções, referências entre perfis/regras/experiências e demais registros existentes.
- Prévia efêmera versus persistência na extensão; falhas de arquivo, versão pública sem arquivo, edição posterior e publicação segura.

## Correção de pretensão salarial

- Validar pergunta numerada da Gupy com CLT e instrução para não colocar valor a combinar, inclusive espaços HTML.
- Conferir preenchimento mensal em BRL, preservação de valor existente e desfazer; outras moedas, períodos e perguntas negativas continuam protegidos.
- Validar identificação por texto próximo quando o campo não possui label associado. Validação funcional pendente na parte 13.

## Perfil de infraestrutura (0.8.0)

- Coberto no formulário local do Edge: pergunta salarial numerada em área de texto, valor de vaga júnior, revisão e inserção explícita, CNH em lista única, contrato sem contexto, proteção de documentos e de aceite, preenchimento de experiência identificada pela empresa e data nativa de mês.
- Coberto em testes de regras: limites salariais, ausência de conversão anual, contrato anunciado e isolamento entre registros profissionais.
- A validar em sessão autenticada: Pandapé e Gupy com campos dependentes, listas pesquisáveis, repetição de registros, máscaras específicas, editor rico, seção recolhida e anexos. Registrar por controle o valor confirmado pelo site e campos pendentes.
- Para atualizar a instalação pessoal, gere o build pessoal, recarregue a extensão e use o botão **Carregar meu cadastro** nas configurações abertas pelo popup. O perfil **Infraestrutura, Suporte e Field Service** reúne as experiências atuais da busca.
