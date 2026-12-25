# Brief: landing page de verdade, com 3D hiper-realista
Dono: Matheus Chiodi, desenvolvedor. Palavras dele: "crie realmente cada site em forma de landing page... cada um deve ter animações 3D com transições, animações com scroll etc., com a ideia de realmente impressionar quem estiver vendo... os itens 3D de forma HIPER-REALISTA". Os 5 sites entram no portfólio dele como prova do que ele constrói. Cada um vira repositório público e vai para a Vercel (o responsável publica; você NÃO faz deploy).
A marca é fictícia. Rodapé discreto: "Marca fictícia. Site criado por Matheus Chiodi." com link https://www.mchiodi.com e "Quero um site assim" para https://www.mchiodi.com/?contato=<slug>.

## Ponto de partida
O repositório atual já tem a base (branch `site`; se não estiver nela, `git fetch origin site && git switch site`). Rode `npm ci`. Stack fixa: Vite, React 19, TS, three 0.187, @react-three/fiber, drei, @react-three/postprocessing, GSAP ScrollTrigger, Lenis. Só CSS próprio (sem Tailwind, sem biblioteca de UI). Já existem src/lib/scroll.ts, src/lib/device.ts e scripts/asset.mjs. Faltam index.html, src/main.tsx e tudo o mais.
`node scripts/asset.mjs model|hdri|texture <id> [1k|2k]` baixa do Poly Haven (CC0, uso livre) e otimiza. Catálogo: https://api.polyhaven.com/assets?t=models|hdris|textures (use um header User-Agent genérico). Confira a API das bibliotecas nos tipos em node_modules antes de usar. GLB vem com meshopt: `useGLTF(url, false, true)`; NÃO use decoder Draco nem `<Environment preset>` (buscam de CDN): tudo é servido do próprio site.

## Hiper-realismo: o que separa foto de "3D de internet"
- Luz primeiro: HDRI de estúdio para reflexos + uma luz principal com sombra suave + contraluz. Reflexos com forma (softbox com Lightformer) desenham metal, couro e vidro. Nada de ambientLight chapado.
- Modelos escaneados com mapas PBR 2K no objeto principal. O que precisar modelar (xícara, lente) vai com geometria densa, bordas chanfradas, espessura real e MeshPhysicalMaterial (clearcoat, transmission com thickness/ior/dispersion, sheen, anisotropy) e imperfeição: micro riscos, variação de rugosidade, impressão sutil.
- Escala e câmera reais: lente 50 a 100 mm (fov 20 a 35), profundidade de campo rasa com foco animado, objeto APOIADO em algo com sombra de contato. Tone mapping AgX ou ACES, vinheta leve, bloom só em brilho estourado. Sem emissivo neon, sem gradiente roxo, sem objeto flutuando sem motivo.
- Compare com fotografia de produto. Se um print parece renderização de jogo, ajuste luz, rugosidade e câmera antes de seguir.

## Direção
- UM gesto 3D memorável (está no seu pedido), guiado pelo scroll numa cena contínua que atravessa a página: a câmera viaja, muda de lente e de luz entre seções; o texto conversa com a cena. Não é um modelo girando ao lado do texto. Transições ligadas ao scroll, contínuas e reversíveis, sem sequestrar a rolagem. O ponteiro mexe na câmera de leve.
- Identidade própria: tipografia (2 famílias no máximo, com caráter, baixadas do Google Fonts e servidas em public/fonts como woff2, licença OFL; NÃO use Inter, Playfair, Space Grotesk, Cormorant), cor, grade e tom de voz da marca. Os 5 sites não podem parecer do mesmo autor de template. Fuja de: creme com serifa e terracota, preto com neon, cards arredondados iguais, rótulo em caixa alta acima de cada título, 01/02/03 sem sequência real, "A · B · C", seta em todo botão, fade-up em tudo.
- É um site que um negócio usaria: abertura, o que oferece com itens e preços de exemplo, como funciona/história, onde e quando (endereço evidentemente fictício), ação principal (reservar/agendar/comprar) que FUNCIONA na própria página: fluxo curto e real, com validação e estado final que diz que é demonstração e nada foi enviado. 5 a 7 seções com alturas e ritmos diferentes.
- Texto em português do Brasil, concreto e com voz de marca. Nada de depoimento, prêmio, número de clientes ou parceiro inventado. Clínica: nenhuma promessa médica.

## Qualidade
- Abertura: nada de tela preta com porcentagem. HTML e título visíveis na hora, 3D entra com uma transição caprichada assim que carrega (pôster leve enquanto isso).
- Orçamento: até ~9 MB no total em desktop, ~5 MB no celular; JS dividido (3D em lazy). 55+ FPS durante o scroll em 1440x900 na RTX 3060, com maxPixelRatio de device.ts; no celular, qualidade 'low' (sem DOF pesado, sombra menor). `frameloop` pausa em aba oculta e quando a cena não aparece.
- Sem WebGL: pôster e conteúdo completo. `prefers-reduced-motion`: sem Lenis nem câmera animada, conteúdo todo visível.
- 320 a 1920 px e 844x390, sem overflow horizontal, toque >= 44px, contraste AA sobre a cena (cuidado: texto em cima de 3D), foco visível, teclado completo, HTML semântico.
- index.html: lang pt-BR, título, descrição, og:title/description/image (public/og.jpg 1200x630 tirada do próprio site), favicon SVG próprio e simples, theme-color.
- README.md curto em português (o repositório é público): o que é, marca fictícia, stack, como rodar, créditos dos modelos/HDRIs (Poly Haven, CC0) e das fontes. Apague do projeto o que não usar em public/.

## Processo
1. Você está numa sessão na nuvem, sem o dono por perto: decida sozinho e não pare para perguntar. Se algo travar, contorne dentro das regras e registre no relatório.
2. Plano curto (paleta de 4 a 6 cores, tipos, roteiro da câmera por seção). Critique: se serviria para qualquer marca, refaça.
3. Primeiro o objeto e a luz até parecer foto; depois a página.
4. Ver: escreva fora do repositório um script Playwright que tira fotos em 12 posições de scroll e olhe as imagens. Aqui provavelmente não há GPU (WebGL por SwiftShader: `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`): o FPS daqui não vale como medida. Use poucos quadros, espere a cena assentar e controle o custo por triângulos, draw calls e textura; o ajuste fino de FPS será feito numa máquina com GPU. Teste 1440x900, 390x844, 320x640, 768x1024, 844x390, sem WebGL e com movimento reduzido, e tire 3 prints em tamanho cheio para julgar realismo. Pelo menos 5 rodadas de crítica.
5. Commits pequenos em português (feat:, fix:) com push a cada etapa que compila, para nada se perder. Use o branch `site` ou, se a sessão exigir, o branch dela. NÃO faça push na main: ela entra por PR depois da revisão. Nunca commite segredo.
6. Fim: `npm run build` limpo, `vite preview` testado, fluxo principal testado de ponta a ponta, tudo enviado.
7. Relatório final em português, até 12 linhas: branch usado, o que fez, medidas (peso, triângulos, tamanhos testados), pendências e o que não foi testado.

## Seu site
Slug: vao-interiores. Marca: Vão, estúdio de arquitetura de interiores. Paleta de matéria: linho #ddd6c8, oliva #5b6b4a, madeira, cal. Grade editorial assimétrica, muito respiro, tipografia sem serifa com desenho próprio.
Gesto memorável: uma única sala, em câmera contínua. Começa vazia, só reboco, piso e a luz da janela; o scroll a mobilia peça por peça (poltrona, tapete, luminária, mesa, livros, quadro), cada uma chegando com peso e assentando, enquanto o sol atravessa a janela da manhã até a noite e as luminárias acendem. Temperatura, ângulo e comprimento da sombra mudam de forma contínua e reversível.
Modelos Poly Haven úteis: mid_century_lounge_chair, modern_arm_chair_01, sofa_03, modern_coffee_table_01, side_table_tall_01, desk_lamp_arm_01, modern_ceiling_lamp_01, decorative_book_set_01, ceramic_vase_03, fancy_picture_frame_01, throw_pillows_01, reboco, madeira e linho em textures. Tapete e cortina você modela.
Interação: escolher entre três paletas de materiais, e a sala troca de tecido e parede ao vivo.
Ação principal: pedir uma visita (ambiente, metragem, estilo, nome) com resumo e confirmação na página.
