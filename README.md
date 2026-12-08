# Prisma Calc

Calculadora web premium feita só com HTML, CSS e JavaScript puro. Sem dependências, sem build, sem `eval`: as expressões são interpretadas por um parser próprio.

## Recursos

**Calculadora**
- Painel científico: `sin`, `cos`, `tan`, inversas, hiperbólicas, `ln`, `log`, `eˣ`, `10ˣ`, `√`, `∛`, `|x|`, `x!`, `xʸ`, `π`, `e`
- Alternância entre graus (DEG) e radianos (RAD)
- Pré-visualização do resultado enquanto você digita
- Porcentagem inteligente (`200 + 10%` = `220`), multiplicação implícita (`2π`, `3(4+1)`), `Ans`
- Memória (MC, MR, M+, M−, MS) e histórico salvo no navegador
- Suporte completo ao teclado físico

**Conversor**: comprimento, massa, temperatura, volume, área, velocidade, tempo e dados, com todas as conversões lado a lado.

**Programador**: HEX / DEC / OCT / BIN sincronizados, largura de 8 a 64 bits, bits clicáveis e operações AND, OR, XOR, NOT, deslocamentos e aritmética (BigInt).

**Ferramentas**: porcentagens, variação percentual, desconto, gorjeta e divisão de conta, financiamento (Tabela Price), juros compostos com aportes, regra de três, diferença entre datas, IMC e estatísticas de uma lista.

**Visual**: tema claro/escuro, 4 cores de destaque, layout responsivo e preferências salvas.

## Atalhos de teclado

| Tecla | Ação |
| --- | --- |
| `0–9` `.` `,` | Números |
| `+` `-` `*` `/` `^` `%` `!` | Operadores |
| `(` `)` | Parênteses |
| `Enter` ou `=` | Calcular |
| `Backspace` | Apagar |
| `Esc` ou `Delete` | Limpar |
| `P` | π |

## Como usar

Abra o `index.html` no navegador. Não há nada para instalar.

Para servir localmente:

```bash
python3 -m http.server 8000
# acesse http://localhost:8000
```

## Testes

O motor de cálculo (`engine.js`) tem testes automatizados que rodam com Node, sem dependências:

```bash
node tests/engine.test.js
```

## Estrutura

```
index.html        estrutura da página
style.css         estilos (temas, cores, responsivo)
engine.js         parser, formatação, conversões, finanças e operações de bits
script.js         interface e interações
tests/            testes do motor de cálculo
```

## Licença

MIT
