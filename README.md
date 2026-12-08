<div align="center">

# Prisma Calc

**Calculadora web premium com modo científico, conversor, modo programador e ferramentas financeiras.**

HTML, CSS e JavaScript puro. Sem frameworks, sem build, sem `eval`.

<p>
  <a href="https://uggyyggyubbig.github.io/prisma-calc/"><img alt="Demo online" src="https://img.shields.io/badge/demo-online-8b5cf6?style=for-the-badge"></a>
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-6366f1?style=for-the-badge">
  <img alt="Sem dependências" src="https://img.shields.io/badge/depend%C3%AAncias-0-34d399?style=for-the-badge">
  <img alt="51 testes passando" src="https://img.shields.io/badge/testes-51%20passando-38bdf8?style=for-the-badge">
</p>

<img src="docs/screenshots/calculadora-dark.png" alt="Prisma Calc no tema escuro" width="860">

</div>

---

## Sumário

- [Destaques](#destaques)
- [Galeria](#galeria)
- [Recursos em detalhe](#recursos-em-detalhe)
- [Atalhos de teclado](#atalhos-de-teclado)
- [Como usar](#como-usar)
- [Arquitetura](#arquitetura)
- [Testes](#testes)
- [Privacidade](#privacidade)
- [Licença](#licença)

## Destaques

| | |
| --- | --- |
| **4 modos em um só lugar** | Calculadora, conversor de unidades, modo programador e 11 ferramentas do dia a dia. |
| **Resultado em tempo real** | O resultado aparece enquanto você digita, sem precisar apertar `=`. |
| **Parser próprio e seguro** | As expressões são interpretadas por um parser de descida recursiva. Nenhum `eval`, nenhum código executado. |
| **Design premium** | Efeito de vidro, gradientes, animações suaves, tema claro e escuro e 4 cores de destaque. |
| **Responsivo** | Funciona do celular ao desktop, com o painel científico recolhível. |
| **Zero dependências** | Abra o `index.html` e pronto. Nada para instalar. |

## Galeria

<table>
  <tr>
    <td align="center"><b>Tema claro</b><br><img src="docs/screenshots/calculadora-light.png" alt="Calculadora no tema claro"></td>
    <td align="center"><b>Conversor de unidades</b><br><img src="docs/screenshots/conversor.png" alt="Conversor de unidades"></td>
  </tr>
  <tr>
    <td align="center"><b>Modo programador</b><br><img src="docs/screenshots/programador.png" alt="Modo programador"></td>
    <td align="center"><b>Ferramentas</b><br><img src="docs/screenshots/ferramentas.png" alt="Ferramentas financeiras e utilitárias"></td>
  </tr>
</table>

<div align="center">
  <b>No celular</b><br>
  <img src="docs/screenshots/mobile.png" alt="Layout para celular" width="260">
</div>

## Recursos em detalhe

### Calculadora

- **Painel científico recolhível** com `sin`, `cos`, `tan`, inversas, hiperbólicas, `ln`, `log`, `eˣ`, `10ˣ`, `√`, `∛`, `|x|`, `x!`, `xʸ`, `π` e `e`.
- **Graus e radianos** com um clique (DEG / RAD).
- **Porcentagem inteligente**: `200 + 10%` resulta em `220`, como numa calculadora de bolso.
- **Multiplicação implícita**: `2π` e `3(4+1)` funcionam sem digitar o `×`.
- **Tolerante a erros**: operador solto no fim é ignorado e parênteses abertos são fechados automaticamente.
- **Memória** (MC, MR, M+, M−, MS) e **`Ans`** para reutilizar o último resultado.
- **Histórico** salvo no navegador, com opção de reutilizar ou copiar cada resultado.
- Números sem ruído de ponto flutuante: `0,1 + 0,2` mostra `0,3`.

### Conversor de unidades

Comprimento, massa, temperatura, volume, área, velocidade, tempo e dados. Edite qualquer um dos lados, inverta as unidades com um clique e veja **todas as conversões** da categoria ao mesmo tempo.

### Modo programador

- **HEX, DEC, OCT e BIN** sincronizados, com agrupamento para facilitar a leitura.
- Largura de **8, 16, 32 ou 64 bits** (aritmética com `BigInt`).
- **Bits clicáveis** para ligar e desligar cada posição.
- Operações **AND, OR, XOR, NOT, `<<`, `>>`, +, −, ×, ÷ e MOD**.
- Mostra o valor **com sinal**, a quantidade de bits ligados e o caractere ASCII correspondente.

### Ferramentas

| Ferramenta | O que calcula |
| --- | --- |
| Quanto é X% de Y? | Percentual de um valor |
| X representa quantos % de Y? | Proporção em porcentagem |
| Variação percentual | Aumento ou redução entre dois valores |
| Desconto | Preço final e economia |
| Gorjeta e divisão da conta | Gorjeta, total e valor por pessoa |
| Financiamento (Tabela Price) | Parcela, total pago e juros |
| Juros compostos | Montante com aportes mensais |
| Regra de três simples | Valor proporcional |
| Diferença entre datas | Dias, semanas, período e dias úteis |
| IMC | Índice de massa corporal e classificação |
| Estatísticas de uma lista | Média, mediana, mín/máx, amplitude e desvio padrão |

Há também uma busca para filtrar as ferramentas.

## Atalhos de teclado

| Tecla | Ação |
| --- | --- |
| `0`–`9` `.` `,` | Números |
| `+` `-` `*` `/` `^` `%` `!` | Operadores |
| `(` `)` | Parênteses |
| `Enter` ou `=` | Calcular |
| `Backspace` | Apagar |
| `Esc` ou `Delete` | Limpar tudo |
| `P` | Inserir π |

## Como usar

Não há nada para instalar. Baixe o projeto e abra o `index.html` no navegador.

```bash
git clone https://github.com/uggyyggyubbig/prisma-calc.git
cd prisma-calc
```

Para servir localmente:

```bash
python3 -m http.server 8000
# acesse http://localhost:8000
```

### Codespaces com desktop gráfico (VNC)

O repositório inclui um [devcontainer](.devcontainer/devcontainer.json) que sobe um ambiente com **área de trabalho gráfica (Fluxbox)**, **Chromium**, **Node** e o site rodando na porta 8000.

1. No GitHub, clique em **Code → Codespaces → Create codespace on main**.
2. Aguarde a criação (a primeira vez demora alguns minutos).
3. Abra a aba **Ports** e clique no ícone de globo da porta **6080** (Desktop noVNC). Senha: `vscode`.
4. Dentro do desktop, abra o Chromium em `http://localhost:8000` para testar o site.

Para usar um cliente VNC de verdade (TigerVNC, RealVNC etc.), encaminhe a porta 5901 com `gh codespace ports forward 5901:5901` e conecte em `localhost:5901`.

### Publicar no GitHub Pages

Em **Settings → Pages**, escolha **Deploy from a branch**, selecione a branch `main` com a pasta `/ (root)` e salve. O site fica disponível em `https://<seu-usuario>.github.io/prisma-calc/`.

## Arquitetura

```
prisma-calc/
├── index.html            estrutura da página
├── style.css             temas, cores de destaque e layout responsivo
├── engine.js             motor de cálculo (sem acesso ao DOM)
├── script.js             interface e interações
├── tests/
│   └── engine.test.js    testes do motor
└── docs/screenshots/     imagens usadas neste README
```

O **`engine.js`** concentra toda a lógica e funciona no navegador e no Node:

- **Parser de descida recursiva** com precedência correta, potência associativa à direita (`2^3^2 = 512`), fatorial, porcentagem e funções.
- **Tabela de unidades** do conversor, com temperatura tratada por funções de conversão.
- **Funções financeiras** (Tabela Price e juros compostos), estatística e diferença entre datas.
- **Operações de bits** com `BigInt` e máscara por largura.

Separar o motor da interface permite testá-lo sem navegador.

## Testes

Os testes cobrem expressões, formatação, conversões, finanças e operações de bits. Rodam com Node, sem instalar nada:

```bash
node tests/engine.test.js
```

## Privacidade

Tudo roda no seu navegador. Nenhum dado é enviado a servidores. O histórico, a memória e as preferências (tema e cor) ficam salvos apenas no `localStorage` do seu dispositivo.

## Licença

Distribuído sob a licença [MIT](LICENSE). Use, modifique e compartilhe à vontade.
