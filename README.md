# Evolução Clínica Offline

PWA local para gerar texto de evolução de enfermaria. Não é um sistema de prontuário nem oferece suporte à decisão clínica.

## Instalação no Android

1. Hospede esta pasta em um endereço HTTPS ou abra-a pelo servidor local da instituição; a instalação por PWA exige um contexto seguro (HTTPS ou localhost).
2. No Chrome para Android, abra o endereço e use **Instalar app** no cabeçalho ou **⋮ > Instalar app / Adicionar à tela inicial**.
3. Se o prompt automático não aparecer, o botão orienta a instalação pelo menu do navegador. A instalação exige HTTPS, manifesto válido e suporte do navegador; o Service Worker fornece o funcionamento offline.
4. Abra o ícone instalado uma vez com conexão disponível para o carregamento inicial. Depois, a aplicação funciona offline.

## Uso

Preencha e selecione apenas o que deve constar na evolução. O texto é atualizado enquanto você digita. Use **Salvar e copiar** ou **Salvar e exportar .docx**; **Copiar**, na área do texto, só copia, sem salvar. Campos, seções e pendências não preenchidos ou não marcados são omitidos. O aplicativo não salva automaticamente dados identificáveis.

## Validação recomendada antes de uso institucional

Abra a aplicação instalada, desligue a conexão do dispositivo, reabra-a e gere uma evolução de teste. Confirme também as políticas locais de segurança da informação e de registro em prontuário.

## Gerenciamento local da enfermaria

- A tela inicial permite cadastrar pacientes em leitos, adicionar/remover leitos e abrir o histórico individual.
- Cada evolução é salva como registro independente, com data editável. O DIH é calculado pela data de internação e pela data da evolução, sem depender de haver visita em todos os dias.
- A data de internação pode ser corrigida na tela do paciente; os DIH históricos são recalculados sem alterar o texto nem a data das evoluções.
- Pendências são mantidas separadamente, com conclusão e data, e também podem ser capturadas do campo Pendências do gerador ao salvar uma evolução.
- Condutas têm histórico diário próprio, agrupado por data. Podem ser registradas diretamente na tela do paciente ou no gerador; neste último caso, entram na seção CONDUTA da evolução e são copiadas para o histórico diário ao salvar.
- Condutas podem ser editadas ou excluídas no painel do paciente. Ao editar uma evolução, os registros de conduta originados nela são sincronizados; registros adicionados diretamente no painel permanecem independentes.
- A página individual apresenta histórico de evoluções, condutas diárias, pendências longitudinais e painel persistente de antibioticoterapia.
- A antibioticoterapia é cadastrada por paciente, com seletor institucional, opção de nome livre e data de início. ATBs podem ser finalizados ou suspensos; a ação apenas registra a data atual de encerramento e mantém o histórico; nenhuma evolução é criada automaticamente.
- A data de internação permanece no cadastro do paciente e é usada para calcular o DIH; não é repetida no formulário de evolução.
- Os registros ficam no IndexedDB do navegador neste dispositivo. Exporte backups JSON regularmente. A restauração substitui os dados locais atuais.

O uso como PWA requer servir os arquivos em HTTPS ou localhost. O pacote inclui ícones PNG 192×192 e 512×512, manifesto com escopo e Service Worker versão 24. O Service Worker atualiza os arquivos pela rede quando disponível e usa o cache apenas como fallback offline. A inicialização da interface não aguarda a verificação de backup externo ou a proteção persistente do armazenamento. O armazenamento local não é sincronizado nem criptografado automaticamente.


## Fluxo de visita (novidades)

- **Nova evolução pré-preenchida:** diagnósticos, alergias, HPP, medicações de uso contínuo e HDA vêm da evolução mais recente do paciente (lidos do próprio texto salvo, inclusive se você o editou). Campos do dia (sinais vitais, débitos, laboratório, subjetivo, impressão e conduta) começam vazios.
- **DIH e antibióticos automáticos:** as duas primeiras linhas do texto trazem `DIH: D#` e `ATB: nome D#`, calculados pela **data da evolução** (campo no topo do gerador), a partir do cadastro do paciente.
- **Pendências no gerador:** as pendências abertas do paciente aparecem como linhas com a opção **Resolvida**. Resolvidas saem do texto e são concluídas ao salvar; as demais permanecem. Pendências novas continuam sendo criadas ao salvar.
- **Condutas anteriores:** bloco recolhível com as condutas do último dia registrado e botão para usá-las como base (nada é copiado automaticamente).
- **Exame físico:** botões **Repetir exame da última evolução** e **Exame normal**. O exame "normal" está definido em `NORMAL_EXAM` no `app.js` e pode ser ajustado ao seu padrão.
- **Salvar e copiar:** um toque copia o texto e salva a evolução no paciente (data e paciente já definidos). **Há uma evolução por paciente e por data:** salvar de novo atualiza a evolução existente e sincroniza suas condutas, sem duplicar. Se já existe evolução de hoje, o botão do paciente vira **Editar evolução de hoje**.
- **Exportar .docx no modelo do hospital:** **Salvar e exportar .docx** (no gerador) ou **Exportar .docx** (ao abrir uma evolução salva) gera, no próprio aparelho, um documento com o logo, o cabeçalho de identificação e uma célula por bloco (internação/diagnósticos/ATB/HDA/HPP/alergias/invasões, uso domiciliar, exames, últimas 24h, subjetivo, exame físico, pareceres, impressão, pendências e CD). O arquivo vai para o compartilhamento do Android (Drive, Docs, e-mail…) ou é baixado. Nome, prontuário e DN ficam em branco no cabeçalho para preenchimento manual (o app não guarda esses dados). O título e o nome do hospital ficam em `DOCX_CONFIG`, no início de `docx-export.js`.
- **Campos novos:** *Invasões / dispositivos* e *Pareceres*, usados no modelo do documento. Invasões e pareceres também são pré-preenchidos a partir da evolução anterior.
- **Modo visita:** cada leito mostra "Evoluído hoje"/"Falta evoluir", pendências abertas e antibióticos com o dia de uso; o painel mostra o progresso do dia (ex.: 6/12) com barra. A evolução é feita sempre dentro do leito.
- **Passagem de plantão:** botão no fim da lista de leitos que monta um texto único (leito, Dx, impressão, ATB, condutas, pendências) para editar e copiar.
- **Reordenar leitos:** segure o ícone ⠿ do leito e arraste (toque ou mouse). Com o ícone focado, as setas do teclado também movem. A ordem é salva e entra no backup.

- **Tela inicial enxuta:** Leitos → resumo de passagem de plantão → Altas (por mês) → **Backup e configurações**, uma aba recolhida por padrão com exportar/restaurar backup, backup externo automático e proteção do armazenamento.
- **Gerador:** os títulos das seções recolhem/expandem ao toque; "Limpar formulário" pede confirmação. Os botões de salvar ficam apenas no fim do formulário, para evitar salvar sem querer ao rolar.
- **Visual:** tema renovado (cartões arredondados, paleta teal/slate, chips, áreas de toque maiores, margens seguras e cor da barra do sistema). As cores ficam nas variáveis do início de `styles.css`.
- **Sinais vitais no exame físico:** PAS, PAD, FC, FR, SpO₂, Tax e HGT aferidos no momento do exame entram como a primeira linha de "EXAME FÍSICO" (`Sinais vitais: PA 120x80 mmHg; FC 78 bpm; …`). São separados das faixas de 24 horas e não são repetidos por "Repetir exame" nem alterados por "Exame normal".

## Reavaliação de paciente já conhecido

- **Dados estáveis x hoje:** o gerador separa o que muda pouco (Dx, alergias, HPP, medicações, invasões, HDA, pareceres, laboratoriais e imagens anteriores) do que se atualiza todo dia. O bloco **Dados estáveis** abre recolhido quando há evolução anterior, mostra de qual evolução foi carregado e marca cada campo como *mantido de dd/mm*, *alterado hoje*, *novo* ou *vazio*. Tudo continua entrando no texto.
- **Acúmulo automático de exames:** o que foi digitado como "de hoje" (laboratoriais e imagens) passa para "anteriores" na evolução seguinte, com a data de cada linha, e fica acumulado até você apagar.
- **Dia de invasões:** escreva `(D0 dd/mm/aa)` no campo de invasões e o app calcula o dia a cada evolução (`CVC VJID D41 (D0 04/11/26)`), sempre com o D0 entre parênteses. Isso vale para o texto, a ficha e o .docx.
- **Antibióticos:** o dia do início conta como **D0** (`Ceftriaxona D3 (D0 11/12/26)`). Para dose única, o dia do início conta como **D1** (`(D1 11/12/26)`); marque ao adicionar o ATB ou depois, no botão "Marcar dose única/contínua".
- **Ficha do paciente:** na tela do leito, um resumo só de leitura montado da última evolução e do cadastro (Dx, alergias, HPP, medicações, invasões e ATB com dia, pareceres, laboratoriais, imagens, pendências e última conduta). Não guarda cópia dos dados: lê o que está na evolução.

## Prescrição (módulo separado)

- **Onde:** botão **Prescrição** na tela do leito. O módulo fica em `prescricao.js` (tela e lógica) e `xlsx-export.js` (planilha), isolado da evolução; só usa uma ponte mínima (`window.AppBridge`). Os dados entram como acréscimo no cadastro do paciente (`prescriptions`, `sheetInfo`) e na biblioteca (`rxLibrary`), e vão no backup normal.
- **Uma prescrição por paciente e por data.** Ao abrir um dia novo, ela já vem copiada da anterior, com selos *mantido*, *alterado* e *novo*; o que não foi mantido aparece em "Não mantidos da prescrição de dd/mm", com botão **Restaurar**. Nada é gravado só por abrir a tela.
- **Blocos** (como no modelo do hospital): Dieta, Medicações, SOS e esquemas, Cuidados e sinais vitais. Cada item tem medicação, dose, via e intervalo; toque para editar, subir/descer ou remover.
- **Biblioteca de itens:** busca ao adicionar e preenchimento automático de dose, via e intervalo. Vem com exemplos tirados do modelo do hospital e é editável em **Biblioteca de itens**.
- **Antibióticos cadastrados:** os que estão em uso e ainda sem item aparecem como aviso para adicionar; no item, o nome sai com o dia e o D0 (`CEFTRIAXONA — D2 (D0 18/12/26)`). Se o antibiótico for encerrado, o item fica sinalizado.
- **Alergia** vem da última evolução. **Nome, idade e prontuário** são opcionais, ficam só neste aparelho e saem em branco se não preenchidos.
- **Exportar .xlsx:** gera a folha A4 paisagem no modelo do hospital (logo, cabeçalho, seis colunas de horário, assinaturas) e abre o compartilhamento do Android (Drive etc.) ou baixa o arquivo. Se houver antibiótico sem item ou item de antibiótico encerrado, o app pergunta antes de exportar.
- O setor padrão (`CMF`) está em `SETOR_PADRAO`, no início de `prescricao.js`. O app é apoio à digitação: a prescrição deve ser conferida antes de assinar.
- **Arrastar itens:** segure o ícone ⠿ de um item e arraste para reordenar ou para outro bloco (por exemplo, de Medicações para SOS); soltar sobre o cabeçalho de um bloco coloca o item no fim dele. A mudança é salva na hora e o item aparece como "alterado" em relação ao dia anterior. No toque, o ícone mantém o arrasto separado da rolagem; o bloco também pode ser trocado ao editar o item.
- **Adicionar item mais limpo:** o modal abre com a busca na biblioteca (itens do bloco primeiro, os já prescritos sinalizados); tocar num item o adiciona direto. "Item livre (digitar)" fica recolhido. A tela só marca *novo* e *alterado*; o resumo no topo conta o resto (ex.: `8 itens · 7 mantido(s) · 1 novo(s)`).
- **Enviar por e-mail:** abre o compartilhamento do sistema (Gmail etc.) com o .xlsx anexado, assunto (`Prescrição leito 613 - 20/12/2026 (CMF)`) e texto prontos, e copia o e-mail da clínica (definido em **Biblioteca e ajustes**) para colar em "Para". Navegadores não permitem anexar arquivo nem preencher o destinatário via `mailto:`; sem compartilhamento nativo, o arquivo é baixado e abre um e-mail com destinatário e assunto para você anexar.


## Envio por e-mail (evolução e prescrição)

- Botão **Enviar por e-mail** na tela do paciente, na evolução salva e na prescrição. Os dois arquivos (evolução .docx e prescrição .xlsx) do mesmo dia seguem juntos no mesmo e-mail; os anexos podem ser desmarcados.
- Destinatários: Clínica Médica Masculina, Clínica Médica Feminina (endereços editáveis em *Biblioteca e ajustes*) e "Outro e-mail" digitado na hora. O app lembra a última escolha.
- Um navegador não preenche o destinatário nem anexa por `mailto:`. Por isso o app copia o e-mail escolhido e abre o compartilhamento do sistema (Gmail etc.) com os arquivos e o assunto prontos; cole o e-mail em "Para". Sem compartilhamento nativo, baixa os arquivos e abre um `mailto:`.

## Biblioteca da prescrição

A biblioteca sugerida inclui tipos de dieta, medicações comuns de enfermaria, SOS usuais (analgésicos, antieméticos, etc.) e cuidados de rotina. Em atualizações, só os itens que faltam são acrescentados, sem alterar o que você editou. As doses são sugestões de adulto: confira sempre antes de assinar.


## Alas, edição completa e histórico de prescrições

- **Alas:** a tela inicial tem as abas CMM (leitos 401–430) e CMF (601–630), e uma aba "Outros" só se existir algum leito fora dessas faixas. Cada aba mostra os pacientes internados da ala; os leitos vagos ficam numa área recolhida ("Leitos vagos"), onde um toque cadastra o paciente. O e-mail padrão do envio segue a ala (CMM = masculina, CMF = feminina). Estatísticas e passagem de plantão valem para a ala selecionada.
- **Editar evolução:** tocar numa evolução salva abre o formulário completo (data, dados estáveis, últimas 24h, exame, exames, impressão, conduta, pendências), preenchido a partir do texto salvo. Salvar atualiza a mesma evolução, sem duplicar. O link "Texto · exportar · enviar · excluir" abre a versão em texto.
- **Sair sem salvar:** a evolução só é gravada ao tocar em "Salvar e copiar" ou "Salvar e exportar .docx"; sair do formulário com alterações pede confirmação. A prescrição salva sozinha a cada alteração.
- **ATB no gerador:** adicionar, finalizar ou suspender antibiótico direto no formulário; o texto da evolução é atualizado na hora.
- **Prescrições (tela do paciente):** lista por data, com "Ver", "Abrir/Editar" e "Usar hoje" (cria a prescrição de hoje a partir de uma antiga).


## Salvar arquivos e enviar por e-mail (v27)

- O Chrome normalmente **não aceita .docx/.xlsx no compartilhamento do sistema**, e um link `mailto:` não anexa arquivos. Por isso o envio por e-mail funciona assim: o app salva os arquivos e mostra o botão **Abrir e-mail**, que abre o Gmail com destinatário, assunto e texto preenchidos; você anexa os arquivos pelo clipe.
- Em *Backup e configurações → Onde salvar os arquivos exportados* há quatro modos: **Padrão** (compartilhar se o celular aceitar; senão baixa), **Perguntar** a cada vez, **Pasta fixa** (escolhida uma vez) e **Baixar direto**. Vale para a evolução (.docx), a prescrição (.xlsx) e o envio por e-mail.
- Escolher pasta depende do Chrome (File System Access). No Android não é possível escolher a pasta Downloads inteira: crie uma pasta própria.

## Sincronização entre aparelhos via Google Drive (v28, opcional)

Mantém PC, tablet e celular iguais. Os dados vão para um arquivo no **seu** Drive, por um script do Google (Apps Script) que só você controla. Sem configurar, o app não envia nada.

**Configurar (uma vez):**
1. No app: *Backup e configurações → Sincronização*. Toque em **1. Gerar senha** e depois **2. Copiar script**.
2. Abra https://script.google.com → **Novo projeto** → apague o conteúdo e cole o script → salve.
3. **Implantar → Nova implantação → App da Web**. *Executar como:* **Eu**. *Quem pode acessar:* **Qualquer pessoa** (a proteção é a senha longa). Implante e autorize (aparece "app não verificado": *Avançado → Acessar (não seguro)*; é o seu próprio script).
4. Copie o endereço que termina em `/exec`, cole no app e toque em **3. Conectar**.
5. Nos outros aparelhos: no primeiro, toque em **Copiar código de pareamento**, cole no campo do endereço do outro e toque em **Conectar**.

**Como funciona:** sincroniza ao abrir, ao voltar ao app, ~6 s depois de salvar, a cada ~90 s e pelo botão. Cada paciente, evolução, pendência, conduta, ATB e prescrição é um registro com data de alteração; vale o mais recente. Exclusões também sincronizam. Telas de edição abertas (gerador, prescrição, janelas) nunca são sobrescritas.

**Cuidados:** relógio do aparelho em horário automático; a senha não vai no backup; o script guarda um backup extra do arquivo a cada 6 h. Dados de pacientes no Drive: confira a norma do hospital/LGPD (prefira iniciais + leito).

## v29: tudo recolhido, configurações enxutas, leitos 431 e 631

- A tela inicial abre com tudo recolhido: leitos vagos, Altas (e os meses dentro), Configurações. Na tela do paciente, a ficha também abre recolhida. O que você abrir permanece aberto enquanto a tela é atualizada (por exemplo, por uma sincronização).
- *Configurações* agora tem três blocos recolhidos: Sincronização com Google Drive, Backup dos dados (manual e automático) e Onde salvar .docx e .xlsx.
- Leitos 431 (CMM) e 631 (CMF) incluídos; quem já usa o app recebe os dois automaticamente, uma única vez.
