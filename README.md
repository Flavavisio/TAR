# Lume · Tarot em português de Portugal

Versão para ensaio local. Python 3.11 ou 3.12 com dados de fuso horário Europe/Lisbon. Usa apenas a biblioteca padrão. Em Windows, se faltar o fuso horário, instale tzdata com python -m pip install tzdata. Extraia o ZIP e execute os comandos na pasta de server.py.

## Arranque local

Em macOS ou Linux

    DEV=1 python3 server.py

Em PowerShell

    $env:DEV="1"
    python server.py

1. Abra http://localhost:8000 (use exatamente este endereço). Crie a conta do responsável. Em DEV, sem SMTP, os e-mails aparecem no terminal. Abra a ligação e confirme o e-mail em 30 minutos.
2. Noutro terminal na mesma pasta execute `python3 server.py admin exemplo@dominio.pt` com o endereço confirmado. Em Windows use python. Atualize a página. Só o operador do servidor pode promover contas.
3. Na Administração, altere Definições, Serviços e Calendário. Lume, Leonor, apresentação, preços, regras e montantes são exemplos. Adicione instruções reais de pagamento, contactos, termos e privacidade. Publique apenas testemunhos autorizados. Os preços são introduzidos em cêntimos. As janelas de disponibilidade geram inícios de 15 em 15 minutos. Repita semanalmente até 52 vezes. Os bloqueios não cancelam reservas existentes.
4. Num navegador privado registe outra conta para testar como cliente. Escolha um serviço e uma hora. Para testar a sala marque uma sessão para poucos minutos depois. O bloqueio dura até 15 minutos ou até ao início, o que ocorrer primeiro.
5. Atualize o painel do administrador. Após comprovar o crédito fora do site, registe o montante e uma referência única. Esta ação manual é a única confirmação de pagamento. Não introduza números de cartões. Não existe cobrança, reembolso automático ou emissão de faturas. Os totais são recebimentos brutos. Trate à parte cancelamentos pagos e transferências tardias.
6. Abra a sala nas duas contas à hora marcada. A ligação individual requer sessão autenticada e só funciona no intervalo da consulta. O tarólogo escolhe o modelo e inicia a tiragem. Em modo digital escolha no leque. Em modo físico indique carta e orientação. O cliente pode guardar apenas a última tiragem. Uma nova tiragem substitui a anterior. O chat é apagado ao terminar. Os resumos ficam na área pessoal em separado.
7. Testes isolados em memória com `python3 test.py`. Pare o servidor com Ctrl+C.

## Configuração

Variáveis de ambiente do processo

- URL — origem exata, por exemplo https://tarot.exemplo.pt, sem caminho. PORT por omissão 8000, escuta local. DB por omissão lume.db. Use um caminho persistente fora de public e mantenha o mesmo DB no comando admin.
- SMTP_HOST, SMTP_PORT (465), SMTP_USER, SMTP_PASSWORD e FROM — SMTP com TLS implícito. Remova DEV fora do ensaio. Sem SMTP nem DEV a fila não envia mensagens. Configure antes de receber utilizadores. Mantenha o processo ativo para os lembretes e eliminação programada.
- Nunca exponha a pasta do projeto como raiz web. Só public contém recursos públicos. A base SQLite e os ficheiros WAL devem permanecer privados.

## Antes de disponibilizar ao público

O servidor HTTP da biblioteca padrão destina-se a ensaios. Migrar o serviço para um servidor de aplicação de produção com HTTPS, limites por cliente e monitorização. O bloqueio de escrita e a presença assumem um único processo. O chat consulta o servidor a cada 850 ms. Para várias instâncias usar transações com exclusão de sobreposições e presença partilhada. Os horários e reservas já têm identificador do tarólogo, mas o perfil público é único e a administração é comum. Não foram criados recursos Supabase.

Preparar cópias de segurança cifradas, restauro, proteção do disco, rotação de segredos, controlo de acessos e testes de carga. Rever a fila SMTP e as entregas em caso de falha. Rever com o responsável pelo tratamento a base legal, destinatários, prazos, contas inativas, conservação de reservas, notas, registos e cópias, exercício de direitos e textos legais. Os textos fornecidos são provisórios. A eliminação da conta exige ausência de reservas ativas, remove contactos e dissocia movimentos. A eliminação lógica não garante limpeza imediata de páginas SQLite ou cópias. Não há cifragem ponta a ponta. Validar o RGPD e a segurança antes de usar dados reais.

O manifesto e o service worker exigem HTTPS ou localhost. A aplicação requer Internet. Ajuste o nome e os ícones em public/app.webmanifest caso mude a marca. Teste a instalação e os fluxos em iOS, Android e computador.

## Recursos visuais

Imagem de capa e 22 arcanos maiores com ilustrações geradas para o projeto. Os 56 menores usam composições vetoriais por naipe e valor. Não são reproduções de um baralho comercial.

## GitHub Pages

O index.html da raiz serve a pré-visualização sem autenticação. Para o serviço completo use server.py que serve public/ e /api.
