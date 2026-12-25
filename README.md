# Vão

Landing page de um estúdio de arquitetura de interiores. Uma única sala em 3D atravessa a página: começa vazia, e a rolagem a mobilia peça por peça enquanto o sol cruza a janela da manhã até a noite.

Marca fictícia. Site criado por [Matheus Chiodi](https://www.mchiodi.com).

## Como rodar

```bash
npm ci
npm run dev      # desenvolvimento
npm run build    # confere os tipos e gera dist/
npm run preview  # serve dist/
```

## Stack

Vite, React 19, TypeScript, three.js com React Three Fiber, drei e postprocessing, GSAP ScrollTrigger e Lenis. CSS próprio.

## Como a cena funciona

- `src/scene/story.ts` é o roteiro: um quadro-chave de câmera, foco e hora do dia por seção. Tudo é função da posição de rolagem, então volta igual ao que foi.
- `src/scene/light-field.ts` soma sete camadas de luz indireta calculadas antes no Blender (céu, cinco posições do sol e lâmpadas). O sol direto e as sombras são ao vivo.
- `src/scene/Room.tsx` monta a sala e assenta os móveis. `src/scene/palettes.ts` guarda as três paletas de materiais.
- Sem WebGL ou com movimento reduzido, a página usa uma vista parada da sala e mantém todo o conteúdo.

Os scripts que modelaram a sala e calcularam a luz ficam em `scripts/blender/`, como referência. Eles rodam com o módulo `bpy` numa pasta de trabalho à parte e não fazem parte do build.

## Créditos

Modelos e materiais do [Poly Haven](https://polyhaven.com), CC0, obtidos já otimizados pelo pacote npm [`fitout-assets`](https://www.npmjs.com/package/fitout-assets):

| Item | Autoria |
| --- | --- |
| Modern Arm Chair 01 | Vibrant Nordic |
| Modern Coffee Table 01 | Amin |
| Side Table Tall 01, Modern Ceiling Lamp 01, Ceramic Vase 01, Hanging Picture Frame 01 | James Ray Cock |
| Potted Plant 01 | Rico Cilliers |
| Book Encyclopedia Set 01 | John Malcolm |
| White Oak Veneer (base do piso) | Jenelle van Heerden |
| Clay Plaster (base do reboco) | Amal Kumar |
| Rough Linen, Wool Boucle | colormass, Rico Cilliers |

Sala, sofá, almofadas, cortina, tapete, luminária de piso, quadro e mapas de luz foram feitos para este projeto.

Fontes [Reem Kufi](https://fonts.google.com/specimen/Reem+Kufi) e [Familjen Grotesk](https://fonts.google.com/specimen/Familjen+Grotesk), licença SIL Open Font License 1.1.
