# Melhorias do Busca Pregão IA

Registro das melhorias feitas por conta própria (rodada diária e ajustes), em linguagem simples.

## 14/12/2026
- **Dispensas eletrônicas que não apareciam:** algumas plataformas (ex.: Portal de Compras Públicas) publicam a dispensa eletrônica no PNCP **sem a data de encerramento das propostas**, e o sistema descartava tudo que vinha sem essa data (era como reconhecia contratação direta já decidida). Agora a dispensa eletrônica de plataforma de disputa entra e fica visível por 7 dias depois de publicada, com o aviso **"Prazo: confira no portal"** (não inventamos a data). Ao subir, o sistema busca de novo as dispensas da última semana que tinham ficado de fora. Exemplo: dispensa de bombons da Fundação Inova Capixaba/ES.
- **Modo escuro:** o selo amarelo "Alerta: ..." (e outros fundos amarelos/laranja e textos vermelhos) ficava ilegível no tema escuro. Agora usa fundo âmbar escuro com letra clara.
- **Licitações desertas — filtro de data:** novo campo "Data do resultado" (qualquer data, últimos 7/15/30/90 dias ou escolher de/até). O filtro fica no link da página. No celular, os botões Todos/Desertos/Fracassados não se sobrepõem mais.
- **Seletor de modalidade corrigido:** a lista fechava sozinha ao marcar a primeira opção (o endereço da página muda a cada filtro e o Quasar fechava a lista). Agora fica aberta, cada modalidade tem caixinha de marcar, o campo mostra os nomes escolhidos e Pregão eletrônico/Dispensa vêm primeiro. A mesma correção vale para UF e Cidades em Oportunidades e para a tela de Alertas.
- **Meus negócios — excluir vários de uma vez:** botão "Selecionar para excluir": toque nos cartões (ou na caixinha da coluna / "Marcar todos") e depois em Excluir. Pede confirmação; só apaga negócios da própria conta. A licitação continua em Oportunidades.
- **Habilitação lê melhor os documentos:** documento salvo como "Outros" agora conta pelo nome do arquivo (ex.: "Contrato Social", "CCMEI", "Requerimento de Empresário", "Alteração contratual", balanço, atestado, alvará, certidões estadual/municipal/falência). Antes ficava "Falta cadastrar" mesmo com o documento enviado.
- **Escolha do modelo da IA (Uso da IA):** quadro "Modelo da IA" para escolher entre Claude Opus 5.5 (padrão) e Claude Sonnet 5.5 (metade do preço). Vale para leitura de edital, perguntas, Assistente, chat do pregoeiro, peças jurídicas e atas. O painel mostra o custo médio por edital de cada modelo no mês, e o resumo do edital mostra qual modelo leu.
- **Oportunidades — filtro "Tipo de órgão":** Prefeituras e órgãos municipais, Câmaras municipais, Governo estadual, Governo federal e Distrito Federal (pode marcar vários). Usa a esfera e o poder que o PNCP informa; registros antigos sem essa informação são reconhecidos pelo nome do órgão. As etiquetas do cartão continuam iguais.
- **Alertas — filtro "Tipo de órgão":** cada alerta pode escolher prefeituras, câmaras, governo estadual, federal ou Distrito Federal (vazio = todos). Vale para a prévia, o Início, o e-mail diário e o Agente Prospector. "Salvar como alerta" em Oportunidades leva o tipo de órgão junto.

## 06/12/2026 (rodada diária, 19h43)
- **Lembrete para conectar o Telegram:** se o Telegram estiver desligado, a tela Início mostra um aviso com o botão "Conectar agora" (leva para Agentes). Sem ele você perde os avisos no celular e o "Esqueci minha senha". Some sozinho quando o Telegram está conectado.

## 06/12/2026
- **Esqueci minha senha (pelo Telegram):** na tela de entrar, o botão "Esqueci minha senha" manda um link para o Telegram já conectado à conta. O link vale 15 minutos e só funciona uma vez; ao tocar, você escolhe a senha nova e já entra no sistema. Seguro: o link só vai para o Telegram da própria conta, a resposta na tela é sempre a mesma (não revela quais e-mails têm conta) e há limite de pedidos.

## 05/12/2026 (rodada diária, 19h43)
- **Pesquisa de preços no celular:** em Histórico de compras → Pesquisa de preços, a tabela escondia à direita o vencedor, o comprador e o link do PNCP. No celular agora cada preço aparece em um cartão com o valor grande, a unidade, a quantidade, o vencedor (toque para ver a empresa), o comprador, a data e o botão "Ver no PNCP".
- **Análise de mercado no celular:** a tabela de fornecedores mostra só Fornecedor, Valor e Participação na tela pequena, para caber sem arrastar para o lado.

## 05/12/2026
- **Documentos cadastrados como "Outros":** o sistema reconhece o tipo pelo nome (ex.: "CND Fgts" → FGTS, "Certidão Negativa de Débitos Trabalhistas" → trabalhista, "Certidao-federal" → federal). Assim o botão **Emitir nova** e o link no aviso do Telegram aparecem sem precisar mudar o tipo. Ao adicionar um arquivo novo, o tipo também já vem sugerido pelo nome.
- **Documentos no celular:** a tabela escondia à direita a validade, a situação e os botões (Emitir nova, editar, apagar). No celular agora cada documento aparece em um cartão com tudo à vista e o botão **Emitir nova** bem visível (azul quando está vencendo ou vencido).

## 04/12/2026 (rodada diária, 19h43)
- **Aviso de certidão vencendo com o link para emitir:** o aviso no sino, no e-mail e no Telegram agora traz, embaixo de cada certidão federal, FGTS, trabalhista ou cartão CNPJ, o link do site oficial para emitir de novo de graça. Pelo celular, é só tocar no link.

## 03/12/2026 (rodada diária, 19h43)
- **Documentos — "Emitir nova":** certidão federal, FGTS (CRF), trabalhista (CNDT) e cartão CNPJ ganharam um botão que abre o site oficial para emitir de novo, de graça (Receita Federal, Caixa e TST). O botão fica em destaque quando o documento está vencido ou perto de vencer. Ao adicionar um documento desses tipos, a janela também mostra o link.

## 02/12/2026 (rodada diária, 19h43)
- **Avisos não lidos na aba do navegador:** quando o sino tem avisos novos, a aba mostra a quantidade antes do nome, ex.: "(3) Meus negócios · Busca Pregão IA". Dá para ver que chegou novidade (licitação nova, edital lido, documento vencendo) mesmo trabalhando em outra aba. Some ao marcar como lidos.

## 01/12/2026 (rodada diária, 19h43)
- **Nome da página na aba do navegador:** cada tela mostra o próprio nome na aba (ex.: "Calculadora de preço · Busca Pregão IA", "Meus negócios · Busca Pregão IA"). Fica fácil achar a aba certa quando você trabalha com várias abertas e no histórico do navegador.

## 01/12/2026
- **"Pagômetro" virou "Termômetro de Pagamento".** O endereço antigo continua funcionando.

## 30/11/2026 (rodada diária, 19h43)
- **Guia "Como usar" atualizado:** ganhou atalhos para Análise de empresas (produtos e marcas do concorrente), Órgãos e Histórico de compras (itens, marcas e todos os licitantes pela ata), e a dica da prévia e do "só produtos/serviços" nos alertas. Agora todas as páginas do menu aparecem no guia.

## 29/11/2026 (rodada diária, 19h43)
- **Aviso de itens desertos dos seus alertas:** todo dia de manhã, se aparecer um item deserto ou fracassado que combina com as palavras de um alerta (respeitando estado e "só produtos/serviços"), chega um aviso no sino e no Telegram, com o item, a quantidade, o valor estimado e o órgão, e um link para a página Licitações desertas. Cada item é avisado uma vez.

## 28/11/2026 (rodada diária, 19h43)
- **"Salvar como alerta" leva o filtro Produtos ou serviços:** em Oportunidades, o alerta criado pelo botão já sai com "Só produtos" ou "Só serviços", conforme o filtro escolhido.
- **Busca Pregão no Chat (Claude/ChatGPT):** dá para pedir só produtos ou só serviços (ex.: "serviços de limpeza em MG" ou "só compras de material de limpeza").

## 27/11/2026 (rodada diária, 19h43)
- **Alertas com "Produtos ou serviços":** cada alerta pode ser "Só produtos" ou "Só serviços" (botões na janela do alerta, com a prévia atualizando na hora). Vale para o resumo do alerta e para o Agente Prospector: quem só vende produtos não recebe serviços de limpeza na triagem, por exemplo.

## 27/11/2026
- **Filtro "Produtos ou serviços"** em Oportunidades, Busca por item e Licitações desertas. Usa a marcação oficial de cada item no PNCP (material ou serviço); quando os itens ainda não foram guardados, usa as palavras do objeto (obra, execução, serviço, manutenção = serviço; aquisição, fornecimento, materiais = produto). Obra "com fornecimento de materiais" conta como serviço.
- **Nova página "Licitações desertas" (menu):** itens em que ninguém participou (deserto) ou ninguém foi aprovado (fracassado), agrupados por licitação, com quantidade, valor que o órgão estimava pagar, filtro por produto, estado e tipo, e atalhos para a página do órgão (licitações abertas) e para "Quem vende isso". Fonte: situação oficial dos itens nos Dados Abertos do Compras.gov.br.
- **Busca por item — "Maior valor":** o botão de ordenação pedia a ordem antiga ao servidor (era preciso clicar duas vezes). Corrigido.

## 26/11/2026 (rodada diária, 19h43)
- **Conectar o Telegram sem demora:** desde a economia de servidor do dia 18, o botão "Verificar" (Agentes → Telegram) podia ficar até 25 segundos rodando se apertado antes de mandar "Começar" ao robô. Agora responde em poucos segundos.

## 25/11/2026 (rodada diária, 19h43)
- **Telegram — licitação nova com os itens:** a mensagem "🆕 Nova licitação na sua triagem" agora traz quantos itens são, o total que o órgão estima pagar e os 3 itens de maior valor (dados oficiais do PNCP, sem custo de IA). Dá para decidir pelo celular se vale abrir. Os itens ficam guardados, então a leitura do edital depois não busca de novo.

## 24/11/2026 (rodada diária, 19h43)
- **Calcular cada item da licitação:** no quadro "Itens e valores que o órgão estima pagar", cada item tem um botão 🧮 que abre a Calculadora de preço já preenchida com o item, o órgão, o estado (para o DIFAL), a quantidade e o valor que o órgão estima pagar. É só colocar o seu custo para ver se compensa.

## 23/11/2026 (rodada diária, 19h43)
- **Itens e valores antes de ler o edital:** na página da licitação, o quadro "Itens e valores que o órgão estima pagar" (dados oficiais do PNCP, sem custo) agora aparece mesmo antes da leitura com IA. Dá para ver os itens e o valor e decidir se vale gastar IA lendo o edital.

## 22/11/2026 (rodada diária, 19h43)
- **Busca mais rápida e mais certeira:** palavrinhas como "de", "a", "para" e "com" eram tratadas como palavras importantes (a busca procurava tudo que começa com "de" ou com "a"). Agora são ignoradas. Na base de teste a busca ficou de 6 a 14 vezes mais rápida e algumas trazem mais resultados ("aquisição de material de expediente para a secretaria": de 65 para 81).
- Revisão automática de 23 páginas no tamanho de celular: nenhuma vaza para os lados e nenhuma tem erro escondido.

## 21/11/2026 (rodada diária, 19h43)
- **Telas sem promessa de e-mail que não sai:** Alertas e Agentes diziam que o resumo e os avisos iam por e-mail, mas o envio de e-mail ainda não está configurado no servidor. Agora as telas avisam isso e explicam onde as novidades aparecem (Início, Meus negócios e Telegram). Quando o e-mail for configurado, os avisos somem sozinhos.

## 20/11/2026 (rodada diária, 19h43)
- **Alertas — prévia na hora:** ao criar ou editar um alerta, enquanto você digita as palavras aparece "Hoje este alerta encontraria X licitações abertas", com 3 exemplos. Se der zero, mostra dica para usar palavras mais gerais. Ajuda a montar alertas que o Agente Prospector consegue usar.

## 19/11/2026 (rodada diária, 19h43)
- **Pesquisa de preços (Histórico de compras) com singular e plural:** a busca achava os itens pela raiz da palavra, mas depois filtrava de novo pela palavra exata e descartava resultados: "copos descartáveis" perdia os itens escritos "Copo descartável", e "material" perdia "materiais". Agora os dois filtros usam a mesma regra. Também melhora o Agente Fornecedor, que usa essa pesquisa.

## 19/11/2026
- **Segurança do login:** depois de 5 senhas erradas para o mesmo e-mail (ou 20 do mesmo endereço de internet) em 15 minutos, o login fica bloqueado por 15 minutos. Impede que alguém fique tentando adivinhar a senha.
- **Cabeçalhos de segurança:** o site não pode mais ser aberto escondido dentro de outro site (golpe do clique escondido), o navegador sempre usa HTTPS e não vaza o endereço das páginas para outros sites.
- **Leitura do edital com os itens e valores oficiais:** a leitura agora mostra o quadro "Itens e valores que o órgão estima pagar", com todos os itens do PNCP (quantidade, unidade, valor unitário e total). O aviso do Agente Leitor no sino e no Telegram também traz quantos itens são, o total estimado e os 5 itens de maior valor.
- **Busca entende singular e plural:** procurar "material de limpeza" não achava as licitações escritas "materiais de limpeza" (e o mesmo com papel/papéis, licitação/licitações, copo/copos). Agora acha as duas formas. Com a base de teste, "material de limpeza" passou de 112 para 445 licitações (dispensas: de 17 para 47). Vale em Oportunidades, Alertas, Agente Prospector, Busca por item, Histórico e Busca no Chat.
- **Aviso de documentos perto de vencer** no sino e no Telegram (30, 15, 7, 3 e 1 dia antes, no dia e se vencer).

## 18/11/2026 (rodada diária, 19h43)
- **Servidor gastando menos (Railway):** a escuta do Telegram perguntava "chegou mensagem?" a cada 4 segundos, umas 21 mil vezes por dia. Agora usa a "espera longa" oficial do Telegram: a pergunta fica aberta até 25 s e volta na hora quando chega mensagem ou toque no botão "Ler este edital". São cerca de 6 vezes menos perguntas, e a resposta ficou até mais rápida.
- **Testes que venciam com o tempo:** dois testes automáticos usavam uma licitação com prazo fixo em 18/11/2026 e quebraram hoje (o sistema, corretamente, não deixa entrar no funil licitação com prazo vencido). Agora usam datas contadas a partir do dia atual.

## 17/11/2026 (rodada diária, 19h43)
- **Calculadora de preço — preço mínimo arredondado para cima:** antes o centavo era arredondado para baixo, e o lance mínimo da tabela mostrava "-0%" e um prejuízo de centavos no total do lote. Agora o preço mínimo e o preço com margem sobem para o centavo seguinte, então o lance mínimo nunca dá prejuízo.
- **Calculadora — tabela "E se fosse outro regime?":** as colunas da direita ficavam cortadas; títulos mais curtos e o aviso do Simples em uma linha separada.
- Conferidas no tema escuro as páginas novas (Calculadora, Fornecedores, Busca por item): sem problemas de leitura.

## 16/11/2026 (rodada diária, 19h43)
- **Agentes → Agente Prospector:** quando não há nenhum alerta cadastrado, aparece um aviso laranja "Falta um alerta" com o botão **Criar alerta** (antes era só uma frase pequena, fácil de não ver). Com alertas, mostra quantos estão sendo usados.
- **Fornecedores:** se a busca digitada não achar vendas (ex.: "ventilador de parede 60cm"), tenta sozinha pela palavra principal ("ventilador") e avisa na tela que fez isso.

## 16/11/2026
- **Agente Fornecedor mais rápido e sem depender do PNCP:** a busca de "quem vende cada item" (Sala de disputa → 4. Fornecedores) agora usa primeiro a base de itens que o sistema guarda todo dia (com vencedor e preço). Responde na hora, mesmo quando o PNCP está fora do ar; o PNCP só completa quando faltam fornecedores. "Papel A4" e parecidos não perdem mais o "A4" na busca.
- **Início — aviso quando a tela não carrega:** se o servidor ou a internet falharem, aparece um aviso com o botão "Tentar de novo" (antes ficavam só blocos cinza).
- **Início — contagem de dias nas disputas:** em "Próximas disputas" aparece "Hoje" (vermelho), "Amanhã" (laranja) ou "Em X dias".
  (Estas duas foram feitas pela rodada diária de 15/11, que não conseguiu publicar por falta de permissão no GitHub, e refeitas aqui.)
- **Nova página "Fornecedores" (menu):** digite um produto e veja quem já vendeu para o governo, por quanto e o contato, sem precisar abrir um negócio. O cartão do Agente Fornecedor (Agentes) agora tem um campo de busca que leva direto para ela.

## Ideias para conversar
- Liberar a rotina diária para publicar sozinha (permissão de envio do repositório na rotina).
