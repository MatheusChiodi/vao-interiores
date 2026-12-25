export type PaletteId = 'cal' | 'oliva' | 'tabaco';

export interface Palette {
  id: PaletteId;
  name: string;
  summary: string;
  materials: { label: string; color: string }[];
}

/** The three material boards. The 3D tints live in scene/palettes.ts. */
export const palettes: Palette[] = [
  {
    id: 'cal',
    name: 'Cal e linho cru',
    summary: 'Parede caiada, linho sem tingir, tapete de lã clara. Devolve luz: boa para sala que recebe pouco sol.',
    materials: [
      { label: 'Cal na parede', color: '#ece6da' },
      { label: 'Linho cru no sofá', color: '#d3c7b1' },
      { label: 'Linho oliva na poltrona', color: '#6b7a58' },
    ],
  },
  {
    id: 'oliva',
    name: 'Oliva de parede inteira',
    summary: 'Tinta mineral oliva até o rodapé e tecido claro na frente. Segura o sol forte da tarde sem ofuscar.',
    materials: [
      { label: 'Oliva na parede', color: '#7d8a68' },
      { label: 'Linho areia no sofá', color: '#e0d6c2' },
      { label: 'Lona crua na poltrona', color: '#c7b48e' },
    ],
  },
  {
    id: 'tabaco',
    name: 'Tabaco e pedra',
    summary: 'Reboco cor de pedra, sofá tabaco, poltrona grafite. Pede luz baixa e fica melhor depois das seis.',
    materials: [
      { label: 'Pedra na parede', color: '#c3b9a8' },
      { label: 'Linho tabaco no sofá', color: '#7a5638' },
      { label: 'Lã grafite na poltrona', color: '#4c4b46' },
    ],
  },
];

export interface Step {
  id: string;
  hour: string;
  title: string;
  text: string;
  detail: string;
  /** Which swatch the caption is printed on. */
  paper: 'linho' | 'oliva' | 'madeira' | 'cal';
  side: 'left' | 'right';
}

export const steps: Step[] = [
  {
    id: 'tapete',
    hour: '8h50',
    title: 'O tapete marca o chão',
    text: 'Antes de qualquer móvel, decidimos onde a conversa acontece. O tapete desenha esse limite sem levantar parede.',
    detail: 'Lã batida, 3,20 × 2,30 m. Sobra um palmo de madeira em volta do sofá.',
    paper: 'linho',
    side: 'left',
  },
  {
    id: 'sofa',
    hour: '10h20',
    title: 'O sofá encosta, a sala se orienta',
    text: 'É a peça mais pesada e a única que quase não muda de lugar. Por isso entra cedo e olha para a janela de lado, nunca de frente.',
    detail: 'Linho lavado, 2,24 m, pés de freijó. Assento a 42 cm do piso.',
    paper: 'oliva',
    side: 'left',
  },
  {
    id: 'poltrona',
    hour: '12h10',
    title: 'A poltrona fica com o melhor sol',
    text: 'Toda casa tem um lugar que o gato escolheria. A gente acha esse ponto na primeira visita e põe uma poltrona nele.',
    detail: 'Madeira maciça e almofada solta, a 1,10 m da janela.',
    paper: 'cal',
    side: 'right',
  },
  {
    id: 'mesa',
    hour: '14h00',
    title: 'A mesa mede o alcance do braço',
    text: 'Quarenta centímetros entre o sofá e o tampo: perto para pousar a xícara, longe para passar o joelho.',
    detail: 'Madeira com tampo de pedra, 1,20 × 0,60 m, altura de 39 cm.',
    paper: 'madeira',
    side: 'left',
  },
  {
    id: 'livros',
    hour: '15h30',
    title: 'Os livros já eram seus',
    text: 'Nada aqui é enfeite comprado por metro. Na visita, separamos o que você já tem e merece ficar à mão.',
    detail: 'Quatro volumes de capa dura, um vaso, uma planta que gosta de sombra.',
    paper: 'linho',
    side: 'right',
  },
  {
    id: 'quadro',
    hour: '17h00',
    title: 'O quadro espera a luz chegar',
    text: 'No fim da tarde o sol atravessa a sala e encontra a parede do fundo. Foi para esse retângulo que deixamos a parede vazia o dia todo.',
    detail: 'Eixo a 1,83 m do piso, alinhado ao centro do sofá.',
    paper: 'oliva',
    side: 'left',
  },
];

export const services = [
  {
    name: 'Leitura de um cômodo',
    text: 'Uma visita de duas horas, com medição e estudo de sol. Você recebe planta, lista do que fica, do que sai e onde cada coisa vai.',
    price: 'R$ 1.900',
    unit: 'valor fechado',
    time: '10 dias',
  },
  {
    name: 'Projeto de interiores',
    text: 'Planta, marcenaria, luz, tecidos e cores, com maquete da sala nas três horas do dia. Inclui duas revisões.',
    price: 'R$ 180',
    unit: 'por m²',
    time: '6 a 9 semanas',
  },
  {
    name: 'Projeto com obra acompanhada',
    text: 'Tudo do projeto, mais orçamento com fornecedores, visita semanal à obra e montagem final com a nossa equipe.',
    price: 'R$ 320',
    unit: 'por m²',
    time: '4 a 7 meses',
  },
  {
    name: 'Só a montagem',
    text: 'A mudança chegou e está tudo em caixa? Passamos um dia colocando cada peça no lugar, com o que você já tem.',
    price: 'R$ 1.200',
    unit: 'por dia',
    time: '1 dia',
  },
];

export const process = [
  { when: 'Semana 1', title: 'Visita', text: 'Medimos o cômodo e anotamos por onde o sol entra às 9h, ao meio-dia e às 17h.' },
  { when: 'Semanas 2 e 3', title: 'Planta', text: 'Duas disposições possíveis, em escala, com as medidas de passagem escritas.' },
  { when: 'Semanas 4 a 6', title: 'Matéria', text: 'Amostras de tecido, tinta e madeira na sua parede, por uma semana inteira.' },
  { when: 'Depois', title: 'Montagem', text: 'Um dia, peça por peça, na mesma ordem que você viu aqui.' },
];
