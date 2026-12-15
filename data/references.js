// Match the rendered paragraph, including paragraphs with Markdown emphasis.
export const references = [
  {
    id: 1, title: '平成4年異線進入事案・関係駅位置図', file: 'fig01-current-network-final',
    first: 2, related: [3, 4, 23],
    after: '両駅間を直接結ぶ営業線はなく、当該列車の実走行距離及び平均速度は算出できなかった。',
  },
  {
    id: 2, title: '旧第零号線推定経路図', file: 'fig02-zero-line-overview',
    first: 6, related: [8, 13, 19, 20, 21, 22, 23],
    after: 'また、旧施設の撤去及び廃止に関する一連の工事記録も発見されていない。',
  },
  {
    id: 3, title: '新橋周辺 三乗降設備関係図', file: 'fig03-shimbashi-three-facilities',
    first: 10, related: [11],
    after: '東京高速鉄道側の新橋駅建設資料には、同社の駅施設、折り返し設備及び東京地下鉄道との接続工事等が記録されているが、上記の地下連絡施設に相当する工事は記載されていない。',
  },
  {
    id: 4, title: '江戸城西丸・明治宮殿位置比較図', file: 'fig04-nishinomaru-palace-comparison',
    first: 15, related: [16, 17, 18],
    after: '修繕の際は、現地を見分のうえ取り計らうこと。',
  },
  {
    id: 5, title: '8・9号連絡側線と旧零号線重複図', file: 'fig05-connection-comparison',
    first: 21, related: [23, 24],
    after: '旧隧道の撤去、移設又は転用に関する記録は確認されていない。',
  },
  {
    id: 6, title: '小石川方面・北方推定経路図', file: 'fig06-koishikawa-northern-estimate',
    first: 22, related: [23, 24],
    after: '北方終端の位置、乗降設備及び地上出入口はいずれも不明である。',
  },
  {
    id: 7, title: '桜田門駅 分岐位置詳細図', file: 'fig07-branch-observation',
    first: 24, related: [],
    after: '設備判定：異常なし',
  },
];

export const mapSources = [
  ['国土地理院「地理院地図Vector」', 'https://maps.gsi.go.jp/development/vt.html'],
  ['PDL 1.0', 'https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html'],
  ['出典記載例', 'https://www.gsi.go.jp/LAW/2930-meizi.html'],
  ['国土交通省「国土数値情報（鉄道データ）」', 'https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html'],
  ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.ja'],
  ['© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'],
  ['ODbL 1.0', 'https://opendatacommons.org/licenses/odbl/1-0/'],
];

export const palaceSources = [
  ['東京都立図書館', 'https://www.library.metro.tokyo.lg.jp/collection/features/digital_showcase/019/08/index.html'],
  ['画像の使用について', 'https://www.library.metro.tokyo.lg.jp/use_image/index.html'],
];
