# Inventário: etapa 29, Portais do cliente

**Só destas telas:** `public/portal.html` (link com `?token=`) e `public/veiculo.html` (etiqueta, com `?chassi=` ou `?id=`). Páginas soltas, sem React; os endereços são escolhidos no Admin e usados no Dossiê NFC.
**Compartilhados que ela edita:** nenhum.

Feito sobre `origin/main` 6c200140. Teste de antes: `ferramentas/teste_portais/teste_portais.cjs`.

## public/portal.html

| função | onde estava | condição | destino novo |
|---|---|---|---|
| nome e logo da empresa no alto e no título | `carregar` | nome e logo só se configurados | igual |
| carregando; "Link inválido" com a explicação | `#loading`, `#error` | sem token, ou o banco não acha o veículo | igual, com faixa e ícone |
| veículo, órgão, chassi, entrega, fim da garantia, OP | `#v-*` | sempre; "—" sem o dado | igual |
| placa | `#v-placa` | `VEICULO.placa` | igual, com a palavra "Placa" |
| situação da garantia (ativa, expirada, sem data) | `setGarantiaBadge` | pela data do fim | igual, com cor, sinal e texto |
| Abrir Chamado | `abrirModal()` | sempre; limpa os campos ao abrir | igual, botão principal |
| Manual do Veículo | `#btn-manual` | `VEICULO.manual_pdf_url` | igual |
| Nossa Localização | `#btn-maps` | sempre; endereço configurado ou "ACN+Sinal+Verde" | igual |
| lista de chamados: nome, data, situação, texto, nota, quem atendeu | `carregarChamados` | nota e atendente só se houver; aviso quando vazia | igual |
| janela do chamado: nome, telefone com máscara, descrição | `#modal-overlay` | sempre | igual, com rótulo ligado ao campo |
| fechar pelo X e clicando fora | `fecharModal`, `fecharModalFora` | sempre | igual |
| recusas: campo vazio, telefone incompleto, motivo do servidor | `enviarChamado` | nessa ordem | igual; o aviso fica acima do botão, sempre à vista |
| enviando, enviado, relê a lista em 1,5 s e fecha em 3 s | `enviarChamado` | `r.ok` | igual |

## public/veiculo.html

| função | onde estava | condição | destino novo |
|---|---|---|---|
| carregando; sem código; não encontrado; erro ao carregar | `init` | sem chassi; sem veículo; exceção | igual, com ícone |
| logo ou nome da empresa; situação da garantia (ativa, expirada, sem informação) | `render` | logo só http(s) | igual |
| modelo, placa, órgão, entrega, fim da garantia | `render` | os três primeiros só se houver | igual |
| Manual do Usuário, ou "Manual, Não disponível" | `render` | `site(v.manual_pdf_url)` | igual |
| Localização ACN | `render` | sempre | igual |
| Abrir Chamado de Garantia, com chassi e placa na janela | `abrirChamadoModal` | sempre | igual, botão principal |
| Área Restrita: janela do PIN, Enter ou Acessar | `verificarPin` | sempre | igual |
| PIN: conferindo, errado com quantas restam, bloqueado 15 min, sem conexão | `verificarPin` | pela resposta do banco | igual |
| serviços, chamados (com telefone) e OPL e chassi | `#area-restrita` | só depois do PIN certo | igual |
| envio do chamado: recusas e resultado em aviso do navegador | `enviarChamado` | igual ao portal | igual |
| Cancelar nas duas janelas | `fecharModal(id)` | sempre | igual |

## O que mudou (nada saiu)

| Antes | Agora |
|---|---|
| Letras de 8 a 13 px, cinza claro | 13 px ou mais, contraste de 4,5 ou mais |
| Botões miúdos, cada um de uma cor | botões de 44 px ou mais; o chamado é o principal |
| Chassi dos dados técnicos em letra de máquina | a mesma letra do resto |
| Ao abrir a janela o foco ficava atrás | o foco vai para a janela |
| Emojis | ícones, desenhados na própria página |
| Situação dos chamados do veículo: tudo que não era concluído nem em atendimento saía em vermelho | cada situação com a sua cor; cancelado em cinza |

Continuam sempre no claro e com o estilo dentro de cada página, porque cada uma pode ser hospedada em outro endereço.

## Consultas, gravações e permissões

As mesmas funções do banco, com os mesmos campos, e o mesmo texto escapado. Do código só mudaram classes, emojis, a cor da situação, a ordem dos botões do veículo, o foco ao abrir a janela e a linha que mantém o aviso do formulário à vista.
