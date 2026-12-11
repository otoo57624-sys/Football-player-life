import { TROPHY_BY_ID } from '../data/trophyCompendium';
import type { PixelTrophyDesign } from '../engine/types';

type PixelTrophyProps = {
  trophyId?: string;
  design?: PixelTrophyDesign;
  primaryColor?: string;
  secondaryColor?: string;
  ribbonColor?: string;
  size?: number;
  locked?: boolean;
  className?: string;
};

type RectDef = [number, number, number, number, string];
type PaletteMap = Record<string, string>;

const O = '#090e1c';

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function shiftHex(hex: string, delta: number, warmShift = 0): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = clampByte(parseInt(clean.slice(0, 2), 16) + delta + warmShift);
  const g = clampByte(parseInt(clean.slice(2, 4), 16) + delta);
  const b = clampByte(parseInt(clean.slice(4, 6), 16) + delta - warmShift);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function compileGrid(rows: string[], palette: PaletteMap): RectDef[] {
  const rects: RectDef[] = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y] ?? '';
    let x = 0;
    while (x < row.length) {
      const ch = row[x]!;
      const fill = ch === '.' || ch === ' ' ? undefined : palette[ch];
      if (!fill) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) {
        w++;
      }
      rects.push([x, y, w, 1, fill]);
      x += w;
    }
  }
  return rects;
}

const TROPHY_GRIDS: Record<string, string[]> = {
  crowned_gold_cup: [
    '..............####..............',
    '..........##..#HH#..##..........',
    '.........#HH#.#Hp#.#HH#.........',
    '.........#Pp#.#pp#.#pP#.........',
    '.........#pP###pp###Pp#.........',
    '.........#PPPPPPPPPPDd#.........',
    '........################........',
    '...#####HHppppppppppppDd#####...',
    '..#HHp##HppppppppppppppD##pDD#..',
    '.#Hp#.#HpHHpppppppppPPDDd#.#DD#.',
    '.#p#..#HpHHppppppppPPPDDd#..#d#.',
    '.#P#..#HpHHpppppppPPPPDDd#..#d#.',
    '.#D#..#HppHppppppPPPPDDDd#..#d#.',
    '..#D###HppppppppPPPPDDDdd###d#..',
    '...#dR#R#ppppppPPPPDDDdd#B#d#...',
    '....###R##ppppPPPPDDDdd##B###...',
    '......#R#.#PPPPPPDDDdd#.#B#.....',
    '......#r#..#PPPPDDDdd#..#b#.....',
    '......#R#...#SSssSDd#...#B#.....',
    '......###...#ssDDddd#...###.....',
    '............#HppppDd#...........',
    '.............#PppDd#............',
    '.............#PppDd#............',
    '............#HPppDDd#...........',
    '..........##SSssssssdd##........',
    '........##TTTTTTTTTTTTTT##......',
    '.......#TTmmmmmmmmmmmmmmTT#.....',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
  ],

  big_ears_amphora: [
    '................................',
    '.........##############.........',
    '........#HHppppppppppPP#........',
    '..######HppHHppppppppPPD######..',
    '.#HHpp##HpHHppppppppPPDD##ppDD#.',
    '#Hp##p##HpHHpppppppPPPDD##p##DD#',
    '#p#..#.#HpHHppppppPPPPDD#.#..#d#',
    '#p#....#HppHpppppPPPPDDD#....#d#',
    '#P#....#HpppppppPPPPDDDD#....#d#',
    '#D#....#pppppppPPPPDDDDd#....#d#',
    '.#D#...#ppppppPPPPDDDDdd#...#d#.',
    '.#d#...#pppppPPPPDDDDddd#...#d#.',
    '..#D####ppppPPPPDDDDddd#####d#..',
    '...#ddR##ppPPPPDDDDddd##B#dd#...',
    '....##R#.#SSssssssssd#.#B##.....',
    '.....#r#..#ssDDDDddd#..#b#......',
    '.....#R#...#PpppDDd#...#B#......',
    '.....#r#....#PppDd#....#b#......',
    '.....#R#....#PppDd#....#B#......',
    '.....###....#PppDd#....###......',
    '...........#HPppDDd#............',
    '..........#HPppppDDd#...........',
    '.........#SSssssssssdd#.........',
    '........################........',
    '.......#TTTTTTTTTTTTTTTT#.......',
    '......#TTmmmmmmmmmmmmmmTT#......',
    '......#Tm##HHHHHHHHHH##mT#......',
    '......#Tm#HppppppppppD#mT#......',
    '......#Tm##DDDDDDDDDD##mT#......',
    '......#mmmmmmmmmmmmmmmmmm#......',
    '......####################......',
    '................................',
  ],

  meisterschale_platter: [
    '................................',
    '..........############..........',
    '.......###HHppppppppDD###.......',
    '.....##HHppppppHHppppppDD##.....',
    '....#HHppppppppppHHppppppDD#....',
    '...#Hppp##ss##pppppp##ss##DD#...',
    '..#Hppp#ssHHss#pppp#ssHHss#DD#..',
    '..#Hpp##sHHHHs######sHHHHs##Dd#.',
    '.#Hppp#sHH##HHppppppHH##HHs#DD#.',
    '.#Hpp#ssH#SSssssssssssS#Hss#DD#.',
    '.#ppp#ss#SSssDDDDDDDDssS#ss#Dd#.',
    '.#ppp#ss#SsDD##HHHH##DDs#ss#Dd#.',
    '.#ppp#ss#SsD#HHppppDd#Ds#ss#Dd#.',
    '.#PPp#ss#SsD#PppppDDd#Ds#ss#Dd#.',
    '.#PPp#ss#SsD#PpppDDdd#Ds#ss#Dd#.',
    '.#PDD#ss#SsDD##DDDD##DDs#ss#dd#.',
    '.#PDD#ss#SSssDDDDDDDDssS#ss#dd#.',
    '.#PDD#ssH#SSssssssssssS#Hss#dd#.',
    '..#DD##sHH##HHDDDDDDHH##HHs#dd#.',
    '..#DDd#sHHHHs########sHHHHs#dd#.',
    '...#DDd#ssHHss#DDDD#ssHHss#dd#..',
    '....#DDd##ss##DDDDDD##ss##dd#...',
    '.....##DDdddddddddddddddd##.....',
    '.......###DDDDDDDDDDDD###.......',
    '..........###kmmmmk###..........',
    '........##TTTTTTTTTTTT##........',
    '.......#TTmmmmmmmmmmmmTT#.......',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
  ],

  hexagone_ring: [
    '................................',
    '..........############..........',
    '........##HHppppppppDD##........',
    '......##HHppppppppppppDD##......',
    '.....#HHppppSSssssSSppppDD#.....',
    '....#HppppSSss####ssSSpppDD#....',
    '...#HpppSSs###....###sSSppDD#...',
    '...#HppSSs#..........#sSSpDD#...',
    '...#SppSs#............#sSSpD#...',
    '...#SppS#.....####.....#SpSD#...',
    '...#SppS#....#HHpp#....#SpSD#...',
    '...#SppS#....#PppD#....#SpSD#...',
    '...#SppS#....#PppD#....#SpSD#...',
    '...#SppS#.....####.....#SpSD#...',
    '...#SppSs#............#sSSpD#...',
    '...#SSpSSs#..........#sSSpDD#...',
    '....#SSpppS###....###SpppDD#....',
    '.....#SSppppSSssssSSppppDD#.....',
    '......#R#pppppppppppppp#B#......',
    '......#r###DDDDDDDDDD###b#......',
    '......#R#....#PppD#....#B#......',
    '......###....#PppD#....###......',
    '...........##SSssdd##...........',
    '........##TTTTTTTTTTTT##........',
    '.......#TTmmmmmmmmmmmmTT#.......',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
    '................................',
    '................................',
  ],

  lotus_gold_spire: [
    '...............##...............',
    '..............#HH#..............',
    '..............#Hp#..............',
    '.............#HppD#.............',
    '............#HHppDD#............',
    '...........#HppppppD#...........',
    '........####HppppppD####........',
    '.......#HHppHHppppppDDdd#.......',
    '......#Hpp##HppppppppD##dd#.....',
    '.....#Hp#.#HpHHppppPPDD#.#d#....',
    '.....#p#..#HppHppppPPDD#..#d#...',
    '.....#D####HppppppPPPDD####d#...',
    '......#SS##HppppppPPDDD##ss#....',
    '.......##R##ppppppPPDD##B##.....',
    '.......#R#..#SSsssssD#..#B#.....',
    '.......#r#...#PpppDD#...#b#.....',
    '.......#R#....#PppD#....#B#.....',
    '.......#r#....#PppD#....#b#.....',
    '.......###....#PppD#....###.....',
    '.............#HPppDd#...........',
    '............#HPppppDd#..........',
    '..........##SSssssssdd##........',
    '........##TTTTTTTTTTTTTT##......',
    '.......#TTmmmmmmmmmmmmmmTT#.....',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
    '................................',
    '................................',
    '................................',
  ],

  engraved_shield: [
    '................................',
    '......####################......',
    '.....#HHppppppppppppppppDD#.....',
    '....#Hpp################ppD#....',
    '....#Hp#SSsssssssssssssd#pD#....',
    '....#Hp#Ss############sd#pD#....',
    '....#Hp#Ss#HHppppppDD#sd#pD#....',
    '....#Hp#Ss#HpppRRpppD#sd#pD#....',
    '....#Hp#Ss#HppRRRRppD#sd#pD#....',
    '....#Hp#Ss#PpppRRpppD#sd#pD#....',
    '....#Hp#Ss#PppppppppD#sd#pD#....',
    '....#Hp#Ss#PppDDDDppD#sd#pD#....',
    '....#HP#Ss##PDDDDDDP##sd#PD#....',
    '....#HP#Sss#PDDDDDDP#ssd#PD#....',
    '.....#P##Sss##DDDD##ssd##D#.....',
    '.....#R##SSss######ssd##B#......',
    '......#r###SSssssssd###b#.......',
    '......#R#...#DDDDDD#...#B#......',
    '......#r#....#DDDD#....#b#......',
    '......###.....#DD#.....###......',
    '...............##...............',
    '.............#mmmm#.............',
    '........##TTTTTTTTTTTT##........',
    '.......#TTmmmmmmmmmmmmTT#.......',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
    '................................',
    '................................',
    '................................',
  ],

  scudetto_wings: [
    '................................',
    '..#####..................#####..',
    '.#HHpp#..................#ppDD#.',
    '.#Hpp#..################..#ppD#.',
    '.#Hp#..#HHppppppppppppDD#..#pD#.',
    '..#P#.#HppHHppppppppPPDDd#.#D#..',
    '..#P###Hpp#SSsssssssd#DDd###D#..',
    '...#PP#Hpp#Ss##RR##sd#DDd#DD#...',
    '...#DD#Ppp#Ss#RRRR#sd#DDd#dd#...',
    '....#D#Ppp#Ss##RR##sd#DDd#d#....',
    '.....###PP#Sssssssssd#dd###.....',
    '.......#DD##SSsssssd##d#........',
    '........#dd##DDDDDD##d#.........',
    '.........###.#PppD#.###.........',
    '.............#PppD#.............',
    '.............#PppD#.............',
    '............#HPppDD#............',
    '..........##SSssssdd##..........',
    '........##TTTTTTTTTTTT##........',
    '.......#TTmmmmmmmmmmmmTT#.......',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  orbital_world_globe: [
    '.............######.............',
    '...........##HHppDD##...........',
    '..........#HHppppppDD#..........',
    '.........#HpHHppppPPDD#.........',
    '........#HpHHppppppPPDD#........',
    '.....####HppHppppppPPDD####.....',
    '...##SSSSppppppppppPPDDssss##...',
    '..#SSssss##ppppppPPDD##ssssss#..',
    '..#Ss####SSssssssssssSS####ss#..',
    '..#Ss#..#HHppppppPPDDDd#..#ss#..',
    '...#s#...#HppppppPPDDd#...#s#...',
    '....##...#PppppPPDDdd#...##.....',
    '......####PpppPPDDddd####.......',
    '....##SSSS#PPDDddddd#ssss##.....',
    '...#SSssss#R#DDddd#R#ssssss#....',
    '...#Sss####R#######R####sss#....',
    '....###..#PpppppppppD#..###.....',
    '.........#PpppppppppD#..........',
    '..........#PPDDDDDDd#...........',
    '..........##SSssssd##...........',
    '........##TTTTTTTTTTTT##........',
    '.......#TTmmmmmmmmmmmmTT#.......',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  spiral_ribbon_globe: [
    '...........##########...........',
    '.........##HHppppppDD##.........',
    '........#HHpHHppppppppD#........',
    '.......#HppHHppppppPPDDd#.......',
    '.......#HpppHppppppPPDDd#.......',
    '.......#Ppppppp##ppPPDDd#.......',
    '........#Ppppp#SS#PPDDd#........',
    '.........#SSsss##sssdd#.........',
    '..........#SSsssssssd#..........',
    '.........#HppSSsssssDD#.........',
    '........#HHppppSSsssDDD#........',
    '........#HpHHppppSSssDD#........',
    '.........#HppHHppppSSDD#........',
    '..........#PpppHHppppD#.........',
    '.........#SSppppppHHpDD#........',
    '........#SSsss##ppppppDD#.......',
    '........#Sssss#R#pppppDD#.......',
    '.........#SSss#R#ppPPDD#........',
    '..........#SSs###PPDDd#.........',
    '..........#PppppppDDd#..........',
    '.........#HPppppppDDdd#.........',
    '.........#SSssssssssdd#.........',
    '........################........',
    '.......#TTTTTTTTTTTTTTTT#.......',
    '......#TTmmmmmmmmmmmmmmTT#......',
    '......#Tm##HHHHHHHHHH##mT#......',
    '......#Tm#HppppppppppD#mT#......',
    '......#Tm##DDDDDDDDDD##mT#......',
    '......#mmmmmmmmmmmmmmmmmm#......',
    '......####################......',
    '................................',
    '................................',
  ],

  liberators_figure: [
    '..............####..............',
    '.............#HHpp#.............',
    '.............#PppD#.............',
    '..........####SSss####..........',
    '.........#HHppppppppDD#.........',
    '..........####PppD####..........',
    '.............#PppD#.............',
    '............#HPppDD#............',
    '...........#SSssssss#...........',
    '........###HHppppppDD###........',
    '.......#HHpHHppppppPPDDd#.......',
    '......#HppHHppppppppPPDDd#......',
    '......#HpppHppppppppPPDDd#......',
    '......#PppppppppppppPPDDd#......',
    '.......#PppppppppppPPDDd#.......',
    '........#PppppppppPPDDd#........',
    '........##SSssssssssdd##........',
    '........#HHppppppppppDD#........',
    '.......#Hpppppp##ppppppD#.......',
    '.......#Pppppp#mm#pppppd#.......',
    '.......#PDDDDD#mm#DDDDDd#.......',
    '.......#DDDDDD####DDDDDd#.......',
    '........################........',
    '.......#TTTTTTTTTTTTTTTT#.......',
    '......#TTmmmmmmmmmmmmmmTT#......',
    '......#Tm##HHHHHHHHHH##mT#......',
    '......#Tm#HppppppppppD#mT#......',
    '......#Tm##DDDDDDDDDD##mT#......',
    '......#mmmmmmmmmmmmmmmmmm#......',
    '......####################......',
    '................................',
    '................................',
  ],

  spiral_flame: [
    '...............###..............',
    '..............#HHp#.............',
    '.............#HHppD#............',
    '............#HppHHpD#...........',
    '...........#HppSSpppD#..........',
    '..........#HppSSsspppD#.........',
    '.........#HppSSss#pppD#.........',
    '.........#PppSSs#HpppD#.........',
    '........#HpppSSs#PppDD#.........',
    '.......#HHpppSSs#PppDD#.........',
    '.......#HpHHppSS#PppDD#.........',
    '.......#HppHHppSSppDDd#.........',
    '........#PpppHHppppDD#..........',
    '.......#R#PppppppppDD#B#........',
    '......#R#.#SSssssssD#.#B#.......',
    '......#r#..#SSssssD#..#b#.......',
    '......#R#...#PpppD#...#B#.......',
    '......###...#PpppD#...###.......',
    '............#PpppD#.............',
    '...........#HPpppDD#............',
    '..........#SSssssssdd#..........',
    '........##TTTTTTTTTTTT##........',
    '.......#TTmmmmmmmmmmmmTT#.......',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  golden_ball: [
    '................................',
    '...........##########...........',
    '.........##HHppppppDD##.........',
    '........#HHpHH##ppppppD#........',
    '.......#HppHH#dd#ppppPPD#.......',
    '......#HppHH#dddd#pppPPDD#......',
    '.....#Hpp##p#dddd#pp##PPDD#.....',
    '.....#Hp#dd#pppppp##dd#PDD#.....',
    '.....#Pp#dd#pppppp#ddd#DDd#.....',
    '.....#PPp##pppppppp##ddDDd#.....',
    '.....#PPPpp##pppp##ppDDDDd#.....',
    '......#PPPpp#dddd#ppDDDDd#......',
    '.......#PPpp#dddd#pDDDDd#.......',
    '........#DDpp####pDDDDd#........',
    '.........##DDDDDDDDDD##.........',
    '..........#SSsssssssd#..........',
    '...........##PpppDD##...........',
    '............#PpppD#.............',
    '...........#HPpppDD#............',
    '.........##SSssssssdd##.........',
    '........################........',
    '.......#TTTTTTTTTTTTTTTT#.......',
    '......#TTmmmmmmmmmmmmmmTT#......',
    '......#Tm##HHHHHHHHHH##mT#......',
    '......#Tm#HppppppppppD#mT#......',
    '......#Tm##DDDDDDDDDD##mT#......',
    '......#mmmmmmmmmmmmmmmmmm#......',
    '......####################......',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  golden_boot: [
    '................................',
    '................................',
    '................................',
    '.....########...................',
    '....#HHppppDD#..................',
    '....#HpHHpppD#..................',
    '....#HpHHpppD#..................',
    '....#HppHpppD###................',
    '....#HppHpppD#SS#...............',
    '....#HppppppD#ss#####...........',
    '....#PpppppppppHHpppp###........',
    '....#PpppSSppppppHHppppDD#......',
    '....#PppSSssppppppppppppDD#.....',
    '....#PppDDDDppppppppppppDD#.....',
    '....#DDDDDDDDDDDDDDDDDDDDd#.....',
    '....######################......',
    '....#SSssssssssssssssssss#......',
    '....######################......',
    '.....#SS#....#SS#....#SS#.......',
    '.....#dd#....#dd#....#dd#.......',
    '.....####################.......',
    '....#TTTTTTTTTTTTTTTTTTTT#......',
    '....#TmmmmmmmmmmmmmmmmmmT#......',
    '....#Tm###HHHHHHHHHH###mT#......',
    '....#Tm##HppppppppppD##mT#......',
    '....#Tm###DDDDDDDDDD###mT#......',
    '....#mmmmmmmmmmmmmmmmmmmm#......',
    '....######################......',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  golden_glove: [
    '................................',
    '............####................',
    '.......####.#HHp#..####.........',
    '......#HHp#.#HpD#.#HHp#.........',
    '......#HpD#.#HpD#.#HpD#..####...',
    '......#HpD#.#HpD#.#HpD#.#HHp#...',
    '...####HpD###HpD###HpD###HpD#...',
    '..#HHp#HpppppHHppppppppppHpD#...',
    '.#HpD##HppHHppppppppppPPPppD#...',
    '.#HpD#HppHHppppSSsssssPPPppD#...',
    '.#PpD#PpppppppSSssssssPPPppD#...',
    '..#Pp#PppppppSSssssssPPPPDD#....',
    '..#PD#PpppppppSSSSssPPPPDDD#....',
    '...#D#PPppppppppppppPPPDDDd#....',
    '....##PPPPPPPPPPPPPPPPDDDD#.....',
    '.....#SSssssssssssssssssd#......',
    '......#RRRRRRRRRRRRRRRRR#.......',
    '......#ddddddddddddddddd#.......',
    '......###################.......',
    '.......#TTTTTTTTTTTTTTT#........',
    '......#TTmmmmmmmmmmmmmTT#.......',
    '......#Tm#HHHHHHHHHHH#mT#.......',
    '......#Tm#HpppppppppD#mT#.......',
    '......#Tm#DDDDDDDDDDD#mT#.......',
    '......#mmmmmmmmmmmmmmmmm#.......',
    '......###################.......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  manager_laurel: [
    '................................',
    '.....###................###.....',
    '....#SS#................#SS#....',
    '...#Sss#...##########...#ssS#...',
    '..#Sss#...#HHppppppDD#...#ssS#..',
    '..#Ss#...#HppHHpp#####....#sS#..',
    '.#Sss#..#HppHHp#nnnnnn####.ssS#.',
    '.#Ss#...#Hpppppp#n##n#ppppD#sS#.',
    '.#Sss#..#Ppppppp#####ppppDd#ssS#',
    '..#Ss#...#PPppppppppppDDd#.#sS#.',
    '..#Ssd#...#DDDDDDDDDDddd#.#dsS#.',
    '...#Ssd#...############..#dsS#..',
    '....#Ssd#.....#PppD#....#dsS#...',
    '.....#Ssd###..#PppD#..###dsS#...',
    '......##Sss#..#PppD#..#ssS##....',
    '........####.#HPppDd#.####......',
    '...........##SSssssdd##.........',
    '........##TTTTTTTTTTTTTT##......',
    '.......#TTmmmmmmmmmmmmmmTT#.....',
    '.......#Tm##HHHHHHHHHH##mT#.....',
    '.......#Tm#HppppppppppD#mT#.....',
    '.......#Tm##DDDDDDDDDD##mT#.....',
    '.......#mmmmmmmmmmmmmmmmmm#.....',
    '.......####################.....',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  pokal_chalice: [
    '..............####..............',
    '............##HHpp##............',
    '..........##HHppppDD##..........',
    '.........#HHpHHppppppD#.........',
    '........#HppHHppppppPPD#........',
    '........#HppHpppSSpppDD#........',
    '........#PppppppSSppDDd#........',
    '.........#PppppppppDDd#.........',
    '..........#SSsssssssd#..........',
    '...........#PppppppD#...........',
    '..........#HPpSSssPPD#..........',
    '.........#HPppSSssPPDD#.........',
    '..........#PPppppppDD#..........',
    '...........#PppSSppD#...........',
    '............#PpSSpD#............',
    '............#PppppD#............',
    '...........#HPppppDD#...........',
    '.........##SSssssssdd##.........',
    '........#HHppppppppppDD#........',
    '........#DDDDDDDDDDDDDD#........',
    '.......#TTTTTTTTTTTTTTTT#.......',
    '......#TTmmmmmmmmmmmmmmTT#......',
    '......#Tm##HHHHHHHHHH##mT#......',
    '......#Tm#HppppppppppD#mT#......',
    '......#Tm##DDDDDDDDDD##mT#......',
    '......#mmmmmmmmmmmmmmmmmm#......',
    '......####################......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  silver_pitcher: [
    '................................',
    '..........############..........',
    '.........#HHppppppppDD#.........',
    '........#HpHHppppppPPDD#........',
    '....#####HppHppppppPPDD####.....',
    '...#HHpp#HppppppSSppPPDD#ppD#...',
    '..#Hp##p#HppppppSSppPPDD##pDD#..',
    '..#p#..#.#PppppppppPPDDD#..#d#..',
    '..#P#....#PppppppppPDDDD#..#d#..',
    '...#D#...#PPppppppPDDDDd#.#d#...',
    '...#d#...#PPppppppDDDDdd##d#....',
    '....#D####SSsssssssssdd###......',
    '.....#ddR##PppppppppDD#.........',
    '......##R#..#PppppDD#...........',
    '.......#r#...#PppDD#............',
    '.......#R#...#PppDD#............',
    '.......###...#PppDD#............',
    '............#HPppDDd#...........',
    '...........#HPppppDDd#..........',
    '.........##SSssssssssdd##.......',
    '........################........',
    '.......#TTTTTTTTTTTTTTTT#.......',
    '......#TTmmmmmmmmmmmmmmTT#......',
    '......#Tm##HHHHHHHHHH##mT#......',
    '......#Tm#HppppppppppD#mT#......',
    '......#Tm##DDDDDDDDDD##mT#......',
    '......#mmmmmmmmmmmmmmmmmm#......',
    '......####################......',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  ornate_urn: [
    '..............####..............',
    '............##HHpp##............',
    '...........#HHppppDD#...........',
    '.........##SSssssssdd##.........',
    '........#HHppppppppppDD#........',
    '...#####HppHHppppppppPPD#####...',
    '..#HHp##HpHHppppppppPPDD##pDD#..',
    '.#Hp#.#HppHpppppppppPPDDd#.#DD#.',
    '.#p#..#HpppppppSSppppPDDd#..#d#.',
    '.#P#..#PppppppSSsspppPDDd#..#d#.',
    '..#D###PpppppppSSpppPDDdd###d#..',
    '...#ddR#PppppppppppPDDdd#B#d#...',
    '....##R##SSsssssssssddd##B##....',
    '......#r#.#PppppppDDd#.#b#......',
    '......#R#..#PppppDDd#..#B#......',
    '......###...#PppDDd#...###......',
    '............#PppDDd#............',
    '...........#HPppDDdd#...........',
    '.........##SSssssssdd##.........',
    '........################........',
    '.......#TTTTTTTTTTTTTTTT#.......',
    '......#TTmmmmmmmmmmmmmmTT#......',
    '......#Tm##HHHHHHHHHH##mT#......',
    '......#Tm#HppppppppppD#mT#......',
    '......#Tm##DDDDDDDDDD##mT#......',
    '......#mmmmmmmmmmmmmmmmmm#......',
    '......####################......',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
  ],

  retirement_statue: [
    '..............####..............',
    '.............#HHpp#.............',
    '.............#HppD#.............',
    '..............####..............',
    '...........##########...........',
    '........###HHppppppDD###........',
    '.......#HHp##HppppD##pDD#.......',
    '.......#p#...#HppD#...#d#.......',
    '.......#P#...#PppD#...#d#.......',
    '.......###...#PppD#...###.......',
    '.............#PppD#.............',
    '............#HPppDD#............',
    '............#Pp##pD#............',
    '............#Pp##pD#............',
    '............#DD##dd#............',
    '...........###....###...........',
    '..........#HHp#..#pDD#..........',
    '..........#ddd#..#ddd#..........',
    '........################........',
    '.......#SSssssssssssssdd#.......',
    '......#SSssssssssssssssdd#......',
    '.....######################.....',
    '....#TTTTTTTTTTTTTTTTTTTTTT#....',
    '...#TTmmmmmmmmmmmmmmmmmmmmTT#...',
    '...#Tm###HHHHHHHHHHHHHH###mT#...',
    '...#Tm##HppppppppppppppD##mT#...',
    '...#Tm##HppRRppppppRRppD##mT#...',
    '...#Tm###DDDDDDDDDDDDDD###mT#...',
    '...#mmmmmmmmmmmmmmmmmmmmmmmm#...',
    '...##########################...',
    '................................',
    '................................',
  ],
};

function resolveGridKey(design: PixelTrophyDesign): string {
  switch (design) {
    case 'crowned_gold_cup':
    case 'laurel_gilt_cup':
    case 'wreath_globe_cup':
    case 'sun_emblem_cup':
    case 'emerald_conference_cup':
      return 'crowned_gold_cup';
    case 'big_ears_amphora':
    case 'silver_gold_amphora':
    case 'gold_amphora':
      return 'big_ears_amphora';
    case 'meisterschale_platter':
    case 'platter_ring':
      return 'meisterschale_platter';
    case 'hexagone_ring':
      return 'hexagone_ring';
    case 'lotus_gold_spire':
    case 'teak_silver_cup':
    case 'crescent_spire_cup':
      return 'lotus_gold_spire';
    case 'engraved_shield':
      return 'engraved_shield';
    case 'scudetto_wings':
    case 'taeguk_winged_cup':
      return 'scudetto_wings';
    case 'orbital_world_globe':
      return 'orbital_world_globe';
    case 'spiral_ribbon_globe':
      return 'spiral_ribbon_globe';
    case 'liberators_figure':
      return 'liberators_figure';
    case 'spiral_flame':
      return 'spiral_flame';
    case 'golden_ball':
      return 'golden_ball';
    case 'golden_boot':
      return 'golden_boot';
    case 'golden_glove':
    case 'golden_boy':
      return 'golden_glove';
    case 'manager_laurel':
      return 'manager_laurel';
    case 'retirement_statue':
      return 'retirement_statue';
    case 'pokal_chalice':
    case 'royal_goblet':
    case 'marbled_silver_chalice':
      return 'pokal_chalice';
    case 'silver_pitcher':
    case 'fluted_silver_cup':
      return 'silver_pitcher';
    case 'ornate_urn':
    case 'three_handled_chalice':
    case 'lotus_bowl':
    default:
      return 'ornate_urn';
  }
}

export function PixelTrophy({
  trophyId,
  design,
  primaryColor,
  secondaryColor,
  ribbonColor,
  size = 48,
  locked = false,
  className = '',
}: PixelTrophyProps) {
  const entry = trophyId ? TROPHY_BY_ID[trophyId] : undefined;
  const resolvedDesign = design ?? entry?.design ?? 'crowned_gold_cup';

  const basePrimary = locked ? '#334155' : (primaryColor ?? entry?.primaryColor ?? '#facc15');
  const baseSecondary = locked ? '#1e293b' : (secondaryColor ?? entry?.secondaryColor ?? '#0284c7');
  const baseRibbon = locked ? '#475569' : (ribbonColor ?? entry?.ribbonColor ?? '#ef4444');

  const palette: PaletteMap = locked
    ? {
        '#': '#090e1c',
        H: '#475569',
        p: '#334155',
        P: '#273549',
        D: '#1e293b',
        d: '#131c2e',
        S: '#475569',
        s: '#334155',
        R: '#334155',
        r: '#475569',
        B: '#334155',
        b: '#475569',
        T: '#334155',
        m: '#1e293b',
        n: '#0f172a',
        k: '#1e293b',
      }
    : {
        '#': O,
        H: shiftHex(basePrimary, 64, 6),
        p: basePrimary,
        P: shiftHex(basePrimary, -18, 4),
        D: shiftHex(basePrimary, -46, 2),
        d: shiftHex(basePrimary, -76, 0),
        S: shiftHex(baseSecondary, 56),
        s: baseSecondary,
        R: baseRibbon,
        r: shiftHex(baseRibbon, 38),
        B: shiftHex(baseSecondary, 18),
        b: shiftHex(baseSecondary, 48),
        T: resolvedDesign === 'teak_silver_cup' ? '#b45309' : '#475569',
        m: resolvedDesign === 'teak_silver_cup' ? '#78350f' : '#1e293b',
        n: '#0f172a',
        k: '#64748b',
      };

  const gridKey = resolveGridKey(resolvedDesign);
  const rows = TROPHY_GRIDS[gridKey] ?? TROPHY_GRIDS.ornate_urn!;
  const rects = compileGrid(rows, palette);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className={`inline-block shrink-0 pixelated ${locked ? 'opacity-65' : ''} ${className}`}
      aria-hidden="true"
    >
      {rects.map(([x, y, w, h, fill], idx) => (
        <rect key={idx} x={x} y={y} width={w} height={h} fill={fill} />
      ))}
    </svg>
  );
}
