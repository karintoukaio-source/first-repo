// =========================================================================
// AI種目自動判別 ＆ 動き・効く場所からの逆引き機能 (exercise-ai.js)
// =========================================================================

const PART_LABELS = {
  chest: '胸',
  back: '背中',
  shoulder: '肩',
  leg: '脚',
  arm: '腕',
  abs: '腹筋',
  treadmill: 'トレッドミル',
  other: 'その他'
};

// 部位ごとの検索ヒント例
const PART_HINTS = {
  all: ['ダンベルを真横に上げる', '前ももを伸ばす', '二の腕の後ろを伸ばす', '内ももを閉じる', 'お尻を持ち上げる', '脇腹をひねる'],
  chest: ['胸の上部を押す', '両腕を前に閉じる', '平行棒で上下する', '腕立て伏せ', '座って前に押す'],
  back: ['上からバーを引く', '座って手前に引く', '片手で腰へ引く', '鉄棒で懸垂', '肩をすくめる'],
  shoulder: ['真横に上げる', '頭の上に押し上げる', '肩の後ろに開く', '顔に向かってロープを引く', '前に上げる'],
  leg: ['前ももを伸ばす', '裏ももを曲げる', '内ももを閉じる', 'お尻を持ち上げる', '片足でしゃがむ', 'ふくらはぎを上げる'],
  arm: ['力こぶを曲げる', '親指を上にして曲げる', '頭の後ろから伸ばす', 'ケーブルを下に押す', '手首を巻く'],
  abs: ['おへそを見て丸める', '仰向けで脚を上げる', 'コロコロ転がす', '脇腹をひねる', 'うつ伏せでキープ'],
  treadmill: ['傾斜をつけて歩く', '一定のペースで走る', '全力と休憩を繰り返す'],
  other: ['自転車を漕ぐ', '体をほぐす', '全身で有酸素']
};

// 言い換え・口語表現の展開辞書
const SYNONYMS = [
  ['二の腕', '上腕三頭筋 三頭筋 腕の裏 腕の後ろ'],
  ['力こぶ', '上腕二頭筋 二頭筋 腕の前'],
  ['お尻', '大臀筋 中臀筋 ヒップ 尻'],
  ['ケツ', '大臀筋 中臀筋 ヒップ お尻'],
  ['前もも', '大腿四頭筋 太もも前 もも前'],
  ['裏もも', 'ハムストリング 太もも裏 もも裏'],
  ['内もも', '内転筋 もも内側 内側'],
  ['外もも', '中臀筋 お尻の横 外側'],
  ['ふくらはぎ', 'カーフ 下腿三頭筋 かかと'],
  ['くびれ', '腹斜筋 脇腹 横腹 ひねる'],
  ['わき腹', '腹斜筋 脇腹 横腹'],
  ['脇腹', '腹斜筋 横腹 くびれ'],
  ['下腹', '下腹部 腹直筋下部 脚を上げる'],
  ['肩の横', '三角筋中部 真横 横に上げる'],
  ['肩の後ろ', '三角筋後部 リア 後ろ'],
  ['肩の前', '三角筋前部 フロント 前に上げる'],
  ['胸の上', '大胸筋上部 鎖骨 インクライン'],
  ['胸の下', '大胸筋下部 ディップス デクライン'],
  ['胸の内側', '大胸筋内側 閉じる フライ'],
  ['背中の広がり', '広背筋 上から引く 懸垂'],
  ['背中の厚み', '僧帽筋中部 菱形筋 手前に引く ロウ'],
  ['首の付け根', '僧帽筋上部 すくめる シュラッグ'],
  ['腰', '脊柱起立筋 背筋 反らす'],
  ['手首', '前腕 リスト 握力'],
  ['懸垂', 'チンニング プルアップ ぶら下がる'],
  ['腕立て', 'プッシュアップ 自重 胸'],
  ['コロコロ', 'アブローラー 腹筋ローラー'],
  ['歩く', 'ウォーキング トレッドミル 有酸素'],
  ['走る', 'ランニング ジョギング トレッドミル 有酸素'],
  ['傾斜', 'インクライン 坂道 トレッドミル ウォーキング']
];

// 種目知識ベース
const KNOWLEDGE_BASE = [
  // 胸
  { name: 'ベンチプレス', part: 'chest', aliases: ['ベンチ', 'バーベルベンチ'], target: '大胸筋全体・三角筋前部・上腕三頭筋', motion: '仰向けに寝てバーベルを胸の上に下ろし真っ直ぐ押し上げる', points: ['肩甲骨を寄せて下げ（下制）、胸をしっかり張る', 'バーはみぞおち付近にコントロールして下ろす', '両足で床を踏ん張り、全身を安定させて押し上げる'], ng: '肩がすくむ / バーを首側に下ろす' },
  { name: 'チェストプレス', part: 'chest', aliases: ['マシンチェストプレス', 'チェストプレスマシン'], target: '大胸筋全体・上腕三頭筋', motion: 'マシンに座ってグリップを前に押し出す胸のトレーニング', points: ['グリップが胸の中央の高さに来るようシートを調整する', '肩甲骨を背もたれにつけて胸を張り、肩が前に出ないように押す', '戻すときは重りが着く手前までゆっくり胸をストレッチさせる'], ng: '押し切ったときに肩が前にすくむ / 肘が上がりすぎる' },
  { name: 'インクラインベンチプレス', part: 'chest', aliases: ['インクラインプレス', 'インクラインバーベル'], target: '大胸筋上部（鎖骨の下）', motion: '角度をつけたベンチに寝てバーベルを斜め上に押し上げる', points: ['ベンチ角度は30度前後に設定する', 'バーは鎖骨の少し下に下ろし、肩甲骨を下げて胸を張る', '肘を開きすぎず、大胸筋上部の伸びを感じながら押し上げる'], ng: '角度が急すぎて肩の前ばかりに効く / 腹側に下ろしすぎる' },
  { name: 'インクラインダンベルプレス', part: 'chest', aliases: ['インクラインダンベル'], target: '大胸筋上部（鎖骨の下）', motion: '斜めベンチに寝て両手のダンベルを胸の上部から押し上げる', points: ['ベンチの角度は30度前後に設定する', '肘は開きすぎず、少し内側（ハの字）を保つ', '鎖骨の少し上に向かって押し上げ、下ろすときに胸を伸ばす'], ng: '角度を上げすぎて肩ばかりに効く' },
  { name: 'ダンベルプレス', part: 'chest', aliases: ['フラットダンベルプレス', 'ダンベルベンチプレス'], target: '大胸筋全体', motion: '平らなベンチに仰向けで両手のダンベルを押し上げる', points: ['肩甲骨を寄せて下げ、胸をしっかり張って構える', '肘を軽くハの字に保ち、胸の横まで深く下ろしてストレッチさせる', 'ダンベル同士をぶつけず、大胸筋の収縮を意識して押し上げる'], ng: '下ろしすぎて肩の前を痛める / 肩がすくむ' },
  { name: 'ダンベルフライ', part: 'chest', aliases: ['フラットダンベルフライ', 'インクラインダンベルフライ'], target: '大胸筋の内側・外側', motion: 'ベンチに寝てダンベルを持った両腕を弧を描くように左右に開閉する', points: ['肘を軽く曲げた角度を固定し、大きな木を抱える軌道で開く', '胸が心地よく伸びる深さで止め、胸の力で弧を描いて閉じる', '閉じ切った位置で1秒止めて大胸筋を絞る'], ng: '肘を伸ばし切って関節を痛める / 重すぎてプレス動作になる' },
  { name: 'ペックフライ', part: 'chest', aliases: ['ペックデック', 'バタフライ', 'マシンフライ'], target: '大胸筋全体・内側', motion: 'マシンに座って両腕を前から中央へ閉じる胸の種目', points: ['グリップが胸の中央〜やや下に来るようにシートの高さを合わせる', '肘を軽く曲げた角度を固定し、大きな木を抱えるイメージで閉じる', '戻すときは胸がしっかりストレッチする位置までゆっくり耐える'], ng: '肘を伸ばし切って肩に負担がかかる / 勢いで閉じる' },
  { name: 'ケーブルフライ', part: 'chest', aliases: ['ケーブルクロスオーバー', 'ケーブルクロス'], target: '大胸筋・胸の内側・下部', motion: '左右のケーブルを引いて体の前で両手を合わせる', points: ['片足を前に出して体を安定させ、胸を張る', '腕ではなく「肘同士を近づける」イメージで中央へ絞る', '中央で1秒止めて大胸筋を収縮させ、ゆっくり戻す'], ng: '肘を曲げてプレス動作になる / 重すぎて体がぶれる' },
  { name: 'ディップス', part: 'chest', aliases: ['ディプス', '平行棒ディップス'], target: '大胸筋下部・上腕三頭筋', motion: '平行棒に両手で体を支えて肘を曲げ伸ばしして上下する', points: ['胸に効かせるため、上体をやや前傾させて顎を引く', '肘を少し外に開きながら、胸が伸びる深さまで下ろす', '押し切った位置で肘を伸ばし切らず、負荷を胸に残す'], ng: '上体が真っ直ぐすぎて腕ばかりに効く / 肩がすくむ' },
  { name: 'プッシュアップ', part: 'chest', aliases: ['腕立て伏せ', '腕立て'], target: '大胸筋・上腕三頭筋・体幹', motion: '床に手をついて体を一直線に保ち肘を曲げて押し上げる自重種目', points: ['頭からかかとまで一直線を保ち、腰が反らないようにする', '手幅は肩幅より少し広めに置き、胸が床スレスレまで下ろす', '手のひらで床を強く押し、胸を内側に寄せる意識で上がる'], ng: '腰が反る / 肘が真横に開きすぎて肩を痛める' },
  { name: 'ダンベルプルオーバー', part: 'chest', aliases: ['プルオーバー'], target: '大胸筋・広背筋', motion: '仰向けでダンベルを頭上から胸の上まで弧を描いて引き上げる', points: ['肘を軽く曲げたまま固定し、頭上へゆっくり下ろして胸を伸ばす', '腕ではなく胸と広背筋の収縮でみぞおちの上まで引き上げる', '腰が浮きすぎないよう腹圧を軽く入れておく'], ng: '肘を大きく曲げ伸ばしして腕の種目になってしまう' },

  // 背中
  { name: 'ラットプルダウン', part: 'back', aliases: ['ラットプル', 'マググリップ'], target: '広背筋（背中の広がり）・大円筋', motion: '座って頭上のバーを鎖骨・胸に向かって引き下ろす', points: ['腕で引かず「肘を脇腹に落とす」意識で引く', '胸を張って鎖骨あたりへ引き、戻すときはゆっくり伸ばす', '小指・薬指側で握ると背中に効かせやすい'], ng: '反動で上体を倒しすぎる / 肩が上がったまま引く' },
  { name: 'シーテッドロウ', part: 'back', aliases: ['シーテッドロー', 'ケーブルロウ', 'ローイングマシン'], target: '広背筋・僧帽筋中部・菱形筋（背中の厚み）', motion: '座って正面のグリップをお腹・みぞおちに向かって水平に引く', points: ['骨盤を立てて背筋を伸ばす', 'みぞおち〜へそに向かって肘を後ろへ引く', '引き切った位置で肩甲骨を寄せて1秒止める'], ng: '背中が丸まる / 腕の力だけで引く' },
  { name: 'ワンハンドダンベルロー', part: 'back', aliases: ['ワンハンドロー', 'ダンベルロウ'], target: '広背筋（片側ずつ集中的に）', motion: 'ベンチに片手と片膝をつき片手でダンベルを腰に向かって引く', points: ['ベンチに片手と片膝をつき、背中が床とほぼ平行になる姿勢を作る', '真上ではなく「お尻のポケット方向」へ弧を描くように肘を引く', '肩を下げたまま引き、下ろすときは広背筋をしっかり伸ばす'], ng: '体を大きくひねって反動で引く / 肩がすくむ' },
  { name: 'ベントオーバーロー', part: 'back', aliases: ['ベントオーバーロウ', 'バーベルロウ'], target: '広背筋・僧帽筋・脊柱起立筋', motion: '上体を前傾させてバーベルをお腹・股関節へ引き上げる', points: ['股関節から折るように上体を45度前後倒し、背筋を真っ直ぐ保つ', 'バーを太ももに沿わせるように、へそ〜股関節方向へ引き上げる', '腹圧をしっかりかけ、動作中に腰が丸まらないようにする'], ng: '腰が丸まる / 反動で上体が起き上がりすぎる' },
  { name: 'チンニング（懸垂）', part: 'back', aliases: ['チンニング', '懸垂', 'プルアップ', 'アシストチンニング'], target: '広背筋・大円筋・上腕二頭筋', motion: 'バーや鉄棒にぶら下がって体を引き上げる', points: ['肩甲骨を下げて胸をバーに近づけるイメージで引き上げる', '肘を脇腹の後ろへ落とす軌道で引く', '下ろすときに脱力せず、ゆっくりコントロールして伸ばす'], ng: '顎だけ無理に乗せて背中が丸まる / 脚の反動で上げる' },
  { name: 'デッドリフト', part: 'back', aliases: ['床引きデッドリフト', 'コンベンショナルデッドリフト'], target: '脊柱起立筋・広背筋・ハムストリング・大臀筋', motion: '床のバーベルを握り背筋を伸ばしたまま立ち上がって引き上げる', points: ['バーをすねのすぐ近くに置き、足裏全体でしっかり床を踏む', '腹圧を入れて背中を真っ直ぐ保ち、胸を張って構える', '足で床を押し、股関節を前に押し出すイメージで立つ'], ng: '腰が丸まったまま引き上げる / バーが体から離れる' },
  { name: 'ルーマニアンデッドリフト', part: 'back', aliases: ['RDL', 'スティッフレッグ'], target: 'ハムストリング（裏もも）・大臀筋・脊柱起立筋', motion: '膝を軽く曲げたままお尻を後ろに引いて上体を倒し裏ももを伸ばす', points: ['背中を真っ直ぐ保ったまま、お尻を真後ろへ突き出すように倒す', 'バーやダンベルは常に太もも・すねの近くを通す', '裏ももが強く伸びた位置から、お尻を締めて立ち上がる'], ng: '腰が丸まる / 膝を曲げすぎて普通のスクワットになる' },
  { name: 'Tバーロー', part: 'back', aliases: ['Tバーロウ'], target: '広背筋・僧帽筋中部', motion: '前傾姿勢でT字のバーを胸・みぞおちに向かって引き上げる', points: ['膝を軽く曲げてお尻を後ろに引き、背筋を真っ直ぐ固定する', '胸を張り、肘を後ろへ引き上げて肩甲骨を寄せる', '下ろすときは重さに負けて背中が丸まらないよう耐える'], ng: '背中が丸まる / 上体を起こしすぎて負荷が抜ける' },
  { name: 'ストレートアームプルダウン', part: 'back', aliases: ['ケーブルプルオーバー', 'ストレートアーム'], target: '広背筋', motion: '肘を伸ばしたままケーブルのバーを上から太ももまで押し下げる', points: ['上体を軽く前傾させ、肘の角度をわずかに曲げたまま固定する', '肩関節を支点に、広背筋の力でバーを太ももへ引き寄せる', '戻すときは広背筋がしっかり伸びる高さまでゆっくり戻す'], ng: '肘を曲げてプレスダウンになる / 反動で上体が起きる' },
  { name: 'バックエクステンション', part: 'back', aliases: ['ハイパーエクステンション', '背筋台', '背筋'], target: '脊柱起立筋（腰・背中下部）・大臀筋', motion: '専用台にうつ伏せになり上体を倒してから背筋で起こす', points: ['股関節の折れ目がパッドの端に合うように位置を調整する', '反りすぎず、頭からかかとまで一直線になる位置まで起こす', 'ゆっくり下ろして背筋のストレッチを感じながら繰り返す'], ng: '勢いよく上体を反らしすぎて腰を痛める' },
  { name: 'シュラッグ', part: 'back', aliases: ['ダンベルシュラッグ', 'バーベルシュラッグ'], target: '僧帽筋上部（首・肩の付け根）', motion: '重りを持って腕を下げたまま肩を耳に向かって真上にすくめる', points: ['肘を曲げず腕を真っ直ぐ垂らしたまま、肩を真上に引き上げる', '一番上で1〜2秒止めて僧帽筋を強く収縮させる', '肩を回さず上下に真っ直ぐ動かす'], ng: '肩をグルグル回す / 反動で跳ね上げる' },

  // 肩
  { name: 'サイドレイズ', part: 'shoulder', aliases: ['ダンベルサイドレイズ', 'ラテラルレイズ'], target: '三角筋中部（肩の横・丸み）', motion: 'ダンベルを持って両腕を真横に広げて肩の高さまで上げる', points: ['肩をすくめず、遠くに放り投げるイメージで横に上げる', '真横よりわずかに斜め前（肩甲骨面）に上げる', '下ろすときに脱力せず、負荷を乗せたまま戻す'], ng: '首の付け根（僧帽筋）に力が入る / 反動で振る' },
  { name: 'ケーブルサイドレイズ', part: 'shoulder', aliases: ['ワンハンドケーブルサイドレイズ'], target: '三角筋中部（肩の横）', motion: '低い位置のケーブルを片手で持って真横に引き上げる', points: ['反対の手で柱を掴んで体を少し傾けると肩の横に効かせやすい', '肩を下げたまま、張力が抜けない位置までゆっくり下ろす', '手首を返さず小指側がわずかに上になる意識で上げる'], ng: '勢いで振り上げる / 肩がすくむ' },
  { name: 'ショルダープレス', part: 'shoulder', aliases: ['ダンベルショルダープレス', 'ミリタリープレス', 'オーバーヘッドプレス'], target: '三角筋前部・中部・上腕三頭筋', motion: '肩の高さからダンベルやバーを頭上へ真っ直ぐ押し上げる', points: ['肘は体の真横より少し前に構える', '腹圧をかけて腰が反らないように押し上げる', '耳の横あたりまで深く下ろしてストレッチさせる'], ng: '腰を反らせる / 肘を後ろに開きすぎる' },
  { name: 'アーノルドプレス', part: 'shoulder', aliases: ['アーノルドダンベルプレス'], target: '三角筋前部・中部', motion: '手のひらを自分に向けた状態からひねりながら頭上へ押し上げる', points: ['スタートは顔の前で手のひらを自分に向け、脇を軽く締める', '押し上げながら手のひらを正面へ回転させて頭上へ上げる', '下ろすときも逆回転でゆっくり元の位置へ戻す'], ng: '腰を反らせる / 回転を急ぎすぎて肩に負担がかかる' },
  { name: 'フロントレイズ', part: 'shoulder', aliases: ['ダンベルフロントレイズ', 'プレートフロントレイズ'], target: '三角筋前部（肩の前）', motion: 'ダンベルやプレートを持って腕を体の真正面に持ち上げる', points: ['上体を反らさず腹圧を入れて姿勢を固定する', '肩の高さ〜目の高さまでコントロールして持ち上げる', '下ろすときに重さに任せずゆっくり戻す'], ng: '上体を後ろに反らせて反動で上げる' },
  { name: 'リアレイズ', part: 'shoulder', aliases: ['リアデルトフライ', 'リバースフライ', 'ペックデックリア'], target: '三角筋後部（肩の後ろ）', motion: '上体を前傾させてダンベルを後ろ斜め横に開く（またはマシンで後ろへ開く）', points: ['上体を深く前傾させ、肩をすくめずに首を長く保つ', '肘を軽く曲げたまま、真横よりやや後ろへ遠くに払うように上げる', '肩甲骨を寄せすぎず、肩の後ろだけで動かす'], ng: '肩甲骨を強く寄せて背中に効いてしまう / 反動で振り上げる' },
  { name: 'ケーブルフェイスプル', part: 'shoulder', aliases: ['フェイスプル'], target: '三角筋後部・僧帽筋・肩インナー', motion: '顔の高さのケーブルロープを額・顔に向かって引き分ける', points: ['滑車を顔〜胸の高さに合わせ、一歩後ろへ下がる', '肘を高く保ちながら、ロープを額の方向へ引き分ける', '引き切った位置で親指を後ろに向けるようにひねり、1秒止める'], ng: '肘が下に落ちる / 腰を反らせて後ろへ倒れ込む' },
  { name: 'アップライトロウ', part: 'shoulder', aliases: ['バーベルアップライトロウ', 'ダンベルアップライトロウ'], target: '三角筋中部・僧帽筋', motion: 'バーやダンベルを体に沿わせて肘を高く引き上げる', points: ['手幅は肩幅程度にし、「肘を天井へ引き上げる」意識で動かす', 'バーを胸〜鎖骨の高さまで引き上げ、肩がすくみすぎないようにする', '下ろすときもゆっくりコントロールする'], ng: '高く上げすぎて肩関節が詰まって痛む' },

  // 脚
  { name: 'スクワット', part: 'leg', aliases: ['バーベルスクワット', 'スミススクワット', 'ゴブレットスクワット'], target: '大腿四頭筋（前もも）・大臀筋（お尻）・ハムストリング', motion: 'バーを担いで膝と股関節を曲げてしゃがみ立ち上がる', points: ['股関節と膝を同時に曲げ、膝とつま先の向きを揃える', 'しゃがむ前に息を吸って腹圧を固める', '足裏全体で床を真下に押して立ち上がる'], ng: '膝が内側に入る / かかとが浮く' },
  { name: 'ハックスクワット', part: 'leg', aliases: ['ハックスクワットマシン'], target: '大腿四頭筋（前もも）・大臀筋', motion: '背もたれに背中をつけて斜めにしゃがみ押し上げる脚のマシン', points: ['背中と腰をパッドにぴったり密着させたまま深くしゃがむ', '膝とつま先の向きを揃え、足裏全体でプレートを押す', 'トップで膝をロックし切らず、前ももの負荷を保つ'], ng: '腰がパッドから浮く / 膝が内側に入る' },
  { name: 'ブルガリアンスクワット', part: 'leg', aliases: ['ブルガリアン', '片足スクワット'], target: '大臀筋（お尻）・ハムストリング（裏もも）・前もも', motion: '後ろ足をベンチに乗せて片足でしゃがみ立ち上がる', points: ['前脚の股関節に体重を乗せ、お尻を斜め後ろに引く', '上体は軽く前傾させ、お尻と裏ももに効かせる', '前脚のかかと〜足裏全体で床を押して立つ'], ng: '後ろ脚で蹴ってしまう / 膝が前に出すぎる' },
  { name: 'ランジ', part: 'leg', aliases: ['フロントランジ', 'バックランジ', 'ウォーキングランジ', 'ダンベルランジ'], target: '大臀筋（お尻）・大腿四頭筋・裏もも', motion: '足を前後に大きく開いて腰を落とし立ち上がる', points: ['前脚の膝とつま先の向きを揃え、上体が左右にぶれないようにする', '後ろ脚の膝が床につく手前まで深く腰を落とす', '前脚のかかと〜足裏全体で床を押して元の姿勢に戻る'], ng: '膝が内側に入る / 歩幅が狭すぎて膝に負担が集中する' },
  { name: 'レッグプレス', part: 'leg', aliases: ['レッグプレスマシン', '45度レッグプレス'], target: '大腿四頭筋（前もも）・大臀筋・裏もも', motion: 'マシンに座って重いプレートを両足で押し出す', points: ['背中とお尻をシートに密着させ、腰が浮かない深さまで下ろす', '膝とつま先の向きを揃え、足裏全体でプレートを押す', '押し切ったときに膝を完全に伸ばし切らず負荷を保つ'], ng: 'お尻が浮いて腰を痛める / 膝を伸ばし切る' },
  { name: 'レッグエクステンション', part: 'leg', aliases: ['エクステンションマシン'], target: '大腿四頭筋（太ももの前側）', motion: '座って足首のパッドを蹴り上げて膝を真っ直ぐ伸ばす', points: ['膝の関節とマシンの回転軸が揃うようシート位置を合わせる', '反動を使わず、伸ばし切ったトップで1秒止めて前ももを絞る', '下ろすときはゆっくり耐え、重りがガチャンと着かないようにする'], ng: '勢いで蹴り上げる / お尻がシートから浮く' },
  { name: 'レッグカール', part: 'leg', aliases: ['シーテッドレッグカール', 'ライイングレッグカール'], target: 'ハムストリング（太ももの裏側）', motion: '座ってまたはうつ伏せで膝を曲げてかかとをお尻へ引き寄せる', points: ['膝の位置をマシンの軸に合わせ、太もも・骨盤をパッドに固定する', 'お尻が浮かないよう意識しながら、かかとをお尻へ引き寄せる', '戻すときにゆっくりコントロールして裏ももを伸ばす'], ng: '腰を反らせてお尻が浮く / 反動で勢いよく曲げる' },
  { name: 'アダクター', part: 'leg', aliases: ['ヒップアダクション', 'インナーサイ'], target: '内転筋（内もも）', motion: 'マシンに座って開いた両脚を内ももで閉じる', points: ['背もたれに背中と骨盤をつけ、反動を使わず内ももで閉じる', '閉じ切った位置で1秒止めて内転筋をしっかり収縮させる', '開くときは内もものストレッチを感じながらゆっくり戻す'], ng: '重すぎてお尻が浮く / 勢いでバタンと開閉する' },
  { name: 'アブダクター', part: 'leg', aliases: ['ヒップアブダクション', 'アウターサイ'], target: '中臀筋・大臀筋（お尻の横・上部）', motion: 'マシンに座って閉じた両脚を外側へ押し開く', points: ['骨盤を立てて座る（少し前傾するとお尻の横に効きやすい）', '膝ではなく「お尻の横の力」でパッドを外側へ押し開く', '開き切った位置で1秒止め、戻すときも負荷を抜かない'], ng: '上体の反動で勢いよく開く / 重りを勢いよくぶつける' },
  { name: 'ヒップスラスト', part: 'leg', aliases: ['グルートブリッジ', 'バーベルヒップスラスト'], target: '大臀筋（お尻全体）・ハムストリング', motion: 'ベンチに背中を乗せて骨盤にバーを置きお尻を高く持ち上げる', points: ['肩甲骨の下あたりをベンチにつけ、足はトップで膝が90度になる位置へ置く', '腰を反らせず、顎を引いたままお尻の力で骨盤を天井へ押し上げる', '一番上で1秒止めてお尻をギュッと締め、ゆっくり下ろす'], ng: '腰を反らせて腰痛になる / 顎が上がって目線が天井を向く' },
  { name: 'カーフレイズ', part: 'leg', aliases: ['スタンディングカーフレイズ', 'シーテッドカーフレイズ'], target: '下腿三頭筋（ふくらはぎ）', motion: 'つま先立ちになるようにかかとを高く上下させる', points: ['親指の付け根（母指球）でしっかり踏み込み、かかとを最大まで上げる', 'トップで1秒止め、下ろすときはふくらはぎが伸びる位置まで深く下ろす', '反動でバウンドさせず、ゆっくりコントロールして行う'], ng: '勢いでピョンピョン跳ねる / 小指側に体重が逃げる' },

  // 腕
  { name: 'ダンベルカール', part: 'arm', aliases: ['アームカール', 'バイセップカール', 'オルタネイトダンベルカール'], target: '上腕二頭筋（力こぶ）', motion: 'ダンベルを持って肘を曲げて力こぶを収縮させる', points: ['肘を体の横で固定し、前後にぶらさない', '巻き上げながら小指側を軽く内側にひねる', '下ろすときにゆっくり耐え、肘を伸ばし切らない'], ng: '上体を反らして反動で持ち上げる' },
  { name: 'ハンマーカール', part: 'arm', aliases: ['ダンベルハンマーカール', 'ケーブルハンマーカール'], target: '上腕筋・腕橈骨筋（腕の厚み・前腕）', motion: '親指を上に向けてダンベルを縦に握り肘を曲げる', points: ['手首をひねらず親指を天井に向けたまま固定して巻き上げる', '肘を体の横で固定し、前後に動かないようにする', 'トップで力こぶの外側と前腕の収縮を感じ、ゆっくり下ろす'], ng: '反動で体を大きく揺らす / 肘が前に出すぎる' },
  { name: 'インクラインダンベルカール', part: 'arm', aliases: ['インクラインカール'], target: '上腕二頭筋長頭（ストレッチ重視）', motion: '斜めベンチに仰向けで腕を後ろに垂らした状態から肘を曲げる', points: ['ベンチを45〜60度に倒し、腕を真下に垂らして二頭筋を伸ばす', '肘の位置を後ろに固定したまま、前腕だけを巻き上げる', '下ろすときにストレッチを感じながらゆっくり戻す'], ng: '上げるときに肘が前に出てしまう / 肩がすくむ' },
  { name: 'プリチャーカール', part: 'arm', aliases: ['プリーチャーカール', 'マシンアームカール'], target: '上腕二頭筋・上腕筋', motion: '傾斜パッドに二の腕の裏を固定して肘を曲げる', points: ['脇の下がパッドの上端にぴったり乗るようにシートを調整する', '反動を使わず、二頭筋の力だけで弧を描くように巻き上げる', '下ろすときに肘を完全に伸ばし切らず、負荷を保つ'], ng: '一番下で勢いよく伸ばし切って肘を痛める' },
  { name: 'バーベルカール', part: 'arm', aliases: ['ストレートバーカール'], target: '上腕二頭筋全体', motion: 'バーベルを逆手で握り両肘を同時に曲げて巻き上げる', points: ['脇を軽く締めて肘を体側で固定し、前後に大きく動かさない', '手首が後ろに反らないように真っ直ぐ保って巻き上げる', '下ろすときにゆっくり耐え、ストレッチを感じる'], ng: '腰を大きく反らせて反動で上げる / 肘が前に出すぎる' },
  { name: 'EZバーアームカール', part: 'arm', aliases: ['EZバーカール', 'Wバーカール'], target: '上腕二頭筋', motion: '波型のEZバーを握って肘を曲げて巻き上げる', points: ['バーの曲がりに沿って自然に握り、手首への負担を抑える', '肘を固定したまま弧を描くように巻き上げ、トップで絞る', '下ろすときに肘を伸ばし切らず負荷を乗せたまま繰り返す'], ng: '反動で体を揺らす / 下ろすときにストンと落とす' },
  { name: 'コンセントレーションカール', part: 'arm', aliases: ['コンセントレーション'], target: '上腕二頭筋（ピーク作り）', motion: 'ベンチに座り太ももの内側に肘を当てて片手でダンベルを巻く', points: ['肘を太ももの内側にしっかり押し当てて完全に固定する', '小指を高く巻き上げるイメージで二頭筋を強く絞る', '反動が使えないため、軽めの重量で1回ずつ丁寧に行う'], ng: '肩を上げて引き上げてしまう' },
  { name: 'フレンチプレス', part: 'arm', aliases: ['オーバーヘッドトライセプスエクステンション', 'トライセプスエクステンション'], target: '上腕三頭筋長頭（二の腕の裏）', motion: 'ダンベルやバーを頭の後ろへ下ろして肘を天井へ伸ばす', points: ['肘を頭の横あたりで固定し、外側に開きすぎないようにする', '頭の後ろへ深く下ろし、二の腕のストレッチを感じる', '肘の位置をなるべく変えずに天井へ向かって押し上げる'], ng: '肘が左右に大きく開く / 勢いよく切り返して肘を痛める' },
  { name: 'ライイングトライセプスエクステンション', part: 'arm', aliases: ['スカルクラッシャー'], target: '上腕三頭筋全体', motion: 'ベンチに仰向けで寝てバーを額や頭上へ下ろしてから肘を伸ばす', points: ['腕を床と垂直より少し頭側へ傾けて構えると負荷が抜けにくい', '肘の位置を固定したまま、額〜頭頂部付近へゆっくり下ろす', '三頭筋の力で弧を描くように押し上げる'], ng: '肘が左右に開く / 勢いでバーを額に近づけすぎる' },
  { name: 'ケーブルプレスダウン', part: 'arm', aliases: ['トライセプスプレスダウン', 'ローププレスダウン'], target: '上腕三頭筋（二の腕）', motion: '上から垂れるケーブルやロープを肘を固定して真下へ押し下げる', points: ['肘を脇腹に固定したまま真下へ押し切る', '戻すときは前腕が床と平行より少し上までで止める', '手首を返さず真っ直ぐ保つ（ロープなら下で左右に開く）'], ng: '体重をかけて上から押し潰す / 肘が体から離れる' },
  { name: 'トライセプスキックバック', part: 'arm', aliases: ['キックバック', 'ダンベルキックバック'], target: '上腕三頭筋（収縮重視）', motion: '上体を前傾させて肘を後ろに固定し前腕を後ろへ真っ直ぐ伸ばす', points: ['肘を体より高い位置でしっかり固定し、上下にぶらさない', '肘が真っ直ぐ伸び切る位置で1秒止めて二の腕を強く絞る', '戻すときは90度くらいまでで止め、反動を使わない'], ng: '重すぎて肘が下がり、腕全体を振ってしまう' },
  { name: 'リストカール', part: 'arm', aliases: ['リバースリストカール', '前腕カール'], target: '前腕屈筋群・伸筋群（手首・前腕）', motion: '前腕をベンチや太ももに乗せて手首だけを上下に巻き上げる', points: ['前腕を完全に固定し、手首の関節だけを大きく動かす', '下ろすときは指先まで転がすようにストレッチさせると効きやすい', '高回数（15〜20回）でじっくり前腕を追い込む'], ng: '重すぎて腕全体が浮いてしまう / 手首を勢いで反らす' },

  // 腹筋
  { name: 'クランチ', part: 'abs', aliases: ['腹筋', 'シットアップ', 'アブドミナルクランチ'], target: '腹直筋上部（シックスパックの上側）', motion: '仰向けで腰を床につけたままおへそを覗き込むように上体を丸める', points: ['腰は床につけたまま、おへそを覗き込むように背中を丸める', '息を吐き切りながら上げ、トップで1秒止めて腹筋を絞る', '下ろすときに頭を床につけ切らず負荷を保つ'], ng: '首を手で引っ張って痛める / 反動で上体を起こしすぎる' },
  { name: 'レッグレイズ', part: 'abs', aliases: ['ハンギングレッグレイズ', 'ニーレイズ', '足上げ腹筋'], target: '腹直筋下部（下腹部）・腸腰筋', motion: '仰向けまたはぶら下がった状態で両脚を揃えて上下させる', points: ['腰が床から浮かないようにお腹に力を入れ続ける', '脚を下ろすときに床スレスレで止め、下腹部の負荷を抜かない', '反動を使わず、骨盤を少し丸め込む意識で持ち上げる'], ng: '腰が反って痛くなる / 脚を勢いで振り上げる' },
  { name: 'アブローラー', part: 'abs', aliases: ['腹筋ローラー', 'コロコロ', '膝コロ', '立ちコロ'], target: '腹直筋全体・体幹', motion: 'ローラーを握って前に転がし腹筋の力で引き戻す', points: ['最初から最後までおへそを見て「背中を丸めた姿勢」をキープする', '腰が反る手前で止め、腹筋の力で引き戻す', '腕を伸ばし切らず、お腹で支えられる可動域から始める'], ng: '腰が反って腰痛の原因になる / お尻を引きすぎて負荷が抜ける' },
  { name: 'ケーブルクランチ', part: 'abs', aliases: ['ニーリングケーブルクランチ'], target: '腹直筋全体（高負荷）', motion: '膝立ちでケーブルロープを頭の横に持ち背中を丸めて下げる', points: ['お尻の位置を固定し、股関節ではなく背骨を丸める動きで下げる', '肘を太もも〜膝に近づけるイメージで息を吐き切る', '戻すときは腹筋を伸ばしながらゆっくり耐える'], ng: 'お尻が後ろに引けてお辞儀動作になってしまう' },
  { name: 'プランク', part: 'abs', aliases: ['フロントプランク', 'サイドプランク', '体幹トレーニング'], target: '腹横筋・腹直筋・体幹全体', motion: 'うつ伏せで肘とつま先で体を一直線に支えてキープする', points: ['頭からかかとまで一直線を保ち、お尻が上がりすぎたり下がったりしないようにする', 'おへそを背骨に引き込む意識で腹圧を入れ、呼吸を止めない', '肩甲骨が落ち込まないよう、肘で床をしっかり押し続ける'], ng: '腰が反って下がる / 息を止めてしまう' },
  { name: 'ロシアンツイスト', part: 'abs', aliases: ['ツイストクランチ', 'バイシクルクランチ', 'サイドベンド', 'ケーブルウッドチョッパー'], target: '腹斜筋（脇腹・くびれ）', motion: '体育座りから上体を少し倒して左右に大きく体をひねる', points: ['背中を軽く丸めて腹筋に力を入れたまま、胸からしっかり左右へひねる', '腕だけ振らず、肩と肋骨ごと大きく回す意識で行う', '足を浮かせて行うとさらに強度が上がる'], ng: '腕だけを左右に振って腹斜筋が動いていない / 腰を反らせる' },

  // トレッドミル
  { name: '傾斜ウォーキング', part: 'treadmill', aliases: ['インクラインウォーキング', '坂道ウォーキング', 'トレッドミルウォーキング'], target: '脂肪燃焼・お尻・裏もも・心肺機能', motion: 'トレッドミルに傾斜をつけて一定の速度で歩く有酸素運動', points: ['傾斜をつけても手すりに体重を預けず、自分の脚でしっかり踏み込む', '背筋を伸ばして視線を正面に向け、腕を後ろへしっかり振る', '会話できる程度の呼吸ペース（時速4km前後・傾斜10〜15度など）を保つ'], ng: '手すりに寄りかかって負荷が逃げる / 猫背になる' },
  { name: 'トレッドミルランニング', part: 'treadmill', aliases: ['ランニング', 'ジョギング', '有酸素ラン'], target: '心肺機能・持久力・脂肪燃焼', motion: 'トレッドミル上を一定ペースで走る', points: ['着地は体の真下を意識し、ドスドスと衝撃を強くしすぎない', '肘を後ろに引くリズムで腕を振り、肩の力を抜く', '最初はウォーミングアップ速度から段階的にペースを上げる'], ng: 'ストライドを広げすぎてかかとから強く着地する / 下を向く' },
  { name: 'HIITインターバルラン', part: 'treadmill', aliases: ['インターバル', 'ダッシュ', 'スプリント'], target: '心肺機能・脂肪燃焼・瞬発力', motion: 'トレッドミルで速いペースのダッシュと緩い歩行を交互に繰り返す', points: ['十分にウォーミングアップしてから高強度区間に入る', '速度切り替え時は転倒しないようベルトの動きに集中する', '終わったあとも急に止まらず3〜5分ほどクールダウン歩行をする'], ng: '準備運動なしでいきなり全力疾走する' },

  // その他
  { name: 'エアロバイク', part: 'other', aliases: ['フィットネスバイク', 'スピンバイク', '自転車'], target: '有酸素運動・大腿四頭筋・心肺機能', motion: '固定された自転車のペダルを一定ペースで漕ぐ', points: ['ペダルが一番下に来たとき膝がわずかに曲がる高さへサドルを調整する', '背筋を軽く伸ばし、ハンドルに体重を乗せすぎない', '膝が内側や外側にブレないよう真っ直ぐ踏み込む'], ng: 'サドルが低すぎて膝を痛める / 猫背でハンドルに寄りかかる' },
  { name: 'クロストレーナー', part: 'other', aliases: ['エリプティカル'], target: '全身の有酸素運動・下半身・腕', motion: '立った状態でハンドルとペダルを楕円軌道で交互に動かす', points: ['足裏全体（特にかかと側）でしっかりペダルを踏む', 'ハンドルも押し引きして上半身と下半身を連動させる', '背筋を伸ばし、胸を張って一定のテンポを保つ'], ng: 'つま先立ちで前かがみになる' },
  { name: 'ローイングエルゴメーター', part: 'other', aliases: ['コンセプト2', 'ボート漕ぎ'], target: '全身有酸素・背中・脚・体幹', motion: 'ボートを漕ぐように脚で蹴ってからハンドルを胸へ引く', points: ['「脚で押す→上体を少し倒す→腕で引く」の順番を意識する', '戻すときは逆順（腕→上体→膝を曲げる）でスムーズに返す', '背中が丸まらないよう体幹を締めて引く'], ng: '脚を伸ばす前に腕だけで引いてしまう / 背中が丸まる' },
  { name: 'ストレッチ・フォームローラー', part: 'other', aliases: ['ストレッチ', '筋膜リリース', 'ケア', 'ウォームアップ'], target: '柔軟性向上・疲労回復・ケガ予防', motion: 'トレーニング前後のストレッチや筋膜リリースで体をほぐす', points: ['反動をつけず、痛気持ちいい位置で呼吸を止めずに20〜30秒伸ばす', 'トレーニング前は動的ストレッチ、終了後は静的ストレッチが効果的', '左右差がないか確認しながら丁寧に行う'], ng: '息を止める / 痛みを我慢して無理に伸ばしすぎる' }
];

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[\s ・\-ー_()（）/／、。,.!！?？]/g, '');
}

function expandQuery(raw) {
  let expanded = String(raw || '');
  SYNONYMS.forEach(([word, extra]) => {
    if (expanded.includes(word)) {
      expanded += ' ' + extra;
    }
  });
  return expanded;
}

function getBigrams(normStr) {
  const set = new Set();
  if (normStr.length < 2) {
    if (normStr) set.add(normStr);
    return set;
  }
  for (let i = 0; i < normStr.length - 1; i++) {
    set.add(normStr.slice(i, i + 2));
  }
  return set;
}

function inferExerciseDetails(rawName, selectedPart) {
  const name = String(rawName || '').trim();
  if (!name) return null;

  const normInput = normalizeText(name);
  if (normInput.length < 2) return null;

  let bestMatch = null;
  let bestScore = 0;

  for (const item of KNOWLEDGE_BASE) {
    const candidates = [item.name, ...(item.aliases || [])];
    let itemScore = 0;

    for (const cand of candidates) {
      const normCand = normalizeText(cand);
      if (!normCand) continue;
      if (normInput === normCand) {
        itemScore = Math.max(itemScore, 100);
      } else if (normInput.includes(normCand) && normCand.length >= 3) {
        itemScore = Math.max(itemScore, 80 + Math.min(15, normCand.length));
      } else if (normCand.includes(normInput) && normInput.length >= 3) {
        itemScore = Math.max(itemScore, 72 + Math.min(15, normInput.length));
      } else {
        const bgIn = getBigrams(normInput);
        const bgCand = getBigrams(normCand);
        let overlap = 0;
        bgIn.forEach(b => { if (bgCand.has(b)) overlap++; });
        const ratio = overlap / Math.max(1, Math.min(bgIn.size, bgCand.size));
        if (overlap >= 2 && ratio >= 0.55) {
          itemScore = Math.max(itemScore, Math.round(ratio * 65));
        }
      }
    }

    if (itemScore > 0 && selectedPart && selectedPart === item.part) {
      itemScore += 8;
    }

    if (itemScore > bestScore) {
      bestScore = itemScore;
      bestMatch = item;
    }
  }

  if (bestMatch && bestScore >= 55) {
    return {
      source: 'exact',
      matchedName: bestMatch.name,
      suggestedPart: bestMatch.part,
      points: bestMatch.points,
      ng: bestMatch.ng
    };
  }

  const patternRules = [
    { keys: ['ぷれす', 'おしあげ', 'ぷっしゅ'], points: ['肩甲骨を安定させて胸を張り、肩がすくまないように押す', '戻す動作をゆっくりコントロールし、対象の筋肉をしっかり伸ばす', '押し切った位置で関節をロックし切らず負荷を保つ'], ng: '反動で押し上げる / 肩がすくむ / 腰を反らせすぎる' },
    { keys: ['ふらい', 'くろす'], points: ['肘を軽く曲げた角度を固定し、弧を描く軌道で開閉する', '閉じ切った位置で1秒止めて筋肉を強く収縮させる', '開くときはストレッチを感じながらゆっくり耐える'], ng: '肘を伸ばし切って関節を痛める / 勢いで開閉する' },
    { keys: ['ろう', 'ろー', 'ぷる', 'ひき'], points: ['腕ではなく「肘を後ろ（または脇腹）へ引く」意識で動かす', '背筋を真っ直ぐ保ち、引き切った位置で肩甲骨を寄せて1秒止める', '戻すときは重さに負けずゆっくり伸ばす'], ng: '背中が丸まる / 腕の力や反動だけで引く' },
    { keys: ['れいず', 'あげ'], points: ['肩をすくめず、反動を使わずにコントロールして持ち上げる', 'トップで一瞬止めて対象の筋肉に負荷を乗せる', '下ろすときに脱力せずゆっくり戻す'], ng: '勢いで振り上げる / 首や腰に余計な力が入る' },
    { keys: ['かーる', 'まきあげ'], points: ['肘の位置を固定し、動作中に前後に大きくぶらさない', 'トップでしっかり収縮させ、下ろすときにゆっくり耐える', '手首を返さず真っ直ぐ保って行う'], ng: '上体を反らせて反動で上げる / 勢いよくストンと下ろす' },
    { keys: ['えくすてんしょん', 'のばす'], points: ['関節の軸を固定し、反動を使わずに狙った筋肉で伸ばし切る', '伸ばし切ったトップで1秒止めて収縮させる', '戻すときにゆっくり耐えて負荷を抜かない'], ng: '勢いで蹴り上げる・振り上げる / 他の部位が浮く' },
    { keys: ['すくわっと', 'らんじ', 'しゃがむ'], points: ['膝とつま先の向きを揃え、腹圧を入れて体幹を安定させる', '足裏全体で床を踏み込み、コントロールしてしゃがみ立ち上がる', '背中が丸まらない深さまで丁寧に行う'], ng: '膝が内側に入る / かかとが浮く / 腰が丸まる' },
    { keys: ['くらんち', 'ついすと', 'ろーらー', 'ぷらんく'], points: ['呼吸を止めず、動作中に息を吐き切りながらお腹を締める', '腰が反らないように腹圧をキープして行う', '反動を使わず腹筋の伸縮を意識してゆっくり動く'], ng: '腰が反って痛くなる / 首に力が入る / 反動で動く' },
    { keys: ['うぉーきんぐ', 'らんにんぐ', 'ばいく', 'とれっどみる', 'ゆうさんそ'], points: ['背筋を伸ばし、呼吸が乱れすぎない一定のペースを維持する', 'マシンや手すりに体重を預けすぎず、体幹を安定させる', '開始前のウォームアップと終了後のクールダウンを意識する'], ng: '猫背になる / 急に強度を上げすぎる' }
  ];

  for (const rule of patternRules) {
    if (rule.keys.some(k => normInput.includes(k))) {
      return {
        source: 'pattern',
        matchedName: name,
        suggestedPart: selectedPart,
        points: rule.points,
        ng: rule.ng
      };
    }
  }

  return null;
}

function searchExercisesByMotion(partFilter, rawQuery) {
  const query = String(rawQuery || '').trim();
  const expanded = expandQuery(query);
  const tokens = expanded
    .split(/[\s 、。,./／・]+/)
    .map(t => normalizeText(t))
    .filter(t => t.length >= 2);
  const fullNorm = normalizeText(expanded);
  const queryBigrams = getBigrams(normalizeText(query));

  const pool = KNOWLEDGE_BASE.filter(item => partFilter === 'all' || item.part === partFilter);

  if (!query) {
    return pool.slice(0, 5).map(item => ({ item, score: 1 }));
  }

  const scored = pool.map(item => {
    const searchTarget = normalizeText(
      [item.name, ...(item.aliases || []), item.target, item.motion, ...(item.points || [])].join(' ')
    );
    const targetBigrams = getBigrams(searchTarget);

    let score = 0;

    tokens.forEach(tok => {
      if (searchTarget.includes(tok)) {
        score += 12 + Math.min(10, tok.length * 2);
      }
      if (normalizeText(item.target).includes(tok)) score += 10;
      if (normalizeText(item.motion).includes(tok)) score += 8;
    });

    let bgHits = 0;
    queryBigrams.forEach(bg => {
      if (targetBigrams.has(bg)) bgHits++;
    });
    score += bgHits * 3;

    if (fullNorm.includes(normalizeText(item.name))) score += 25;

    return { item, score };
  });

  return scored
    .filter(s => s.score >= 6)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function initExerciseAI() {
  const addModal = document.getElementById('add-modal');
  const modalBox = addModal?.querySelector('.modal-box');
  const partSelect = document.getElementById('new-ex-part');
  const nameInput = document.getElementById('new-ex-name');
  const pointsTextarea = document.getElementById('new-ex-points');
  const ngInput = document.getElementById('new-ex-ng');
  const submitBtn = document.getElementById('submit-new-exercise');
  const openBtn = document.getElementById('open-add-modal');

  if (!modalBox || !partSelect || !nameInput || !pointsTextarea || !ngInput || !submitBtn) {
    return;
  }

  const style = document.createElement('style');
  style.textContent = `
    .ai-mode-switch {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      margin-bottom: 12px;
      background: #0f172a;
      padding: 4px;
      border-radius: 10px;
      border: 1px solid #374151;
    }
    .ai-mode-btn {
      background: transparent;
      color: #9ca3af;
      border: none;
      border-radius: 7px;
      padding: 8px 6px;
      font-size: 0.8rem;
      font-weight: bold;
      cursor: pointer;
    }
    .ai-mode-btn.active {
      background: #3b82f6;
      color: #fff;
    }
    .ai-finder-box {
      background: #161e2e;
      border: 1px solid rgba(59, 130, 246, 0.5);
      border-radius: 10px;
      padding: 12px;
      margin-bottom: 14px;
    }
    .ai-finder-title {
      font-size: 0.86rem;
      font-weight: bold;
      color: #93c5fd;
      margin-bottom: 8px;
    }
    .ai-hint-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin: 6px 0 10px;
    }
    .ai-hint-chip {
      background: #0f172a;
      color: #d1d5db;
      border: 1px solid #374151;
      border-radius: 999px;
      padding: 3px 9px;
      font-size: 0.72rem;
      cursor: pointer;
    }
    .ai-finder-results {
      display: grid;
      gap: 8px;
      margin-top: 10px;
    }
    .ai-finder-card {
      background: #0f172a;
      border: 1px solid #374151;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .ai-finder-card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      margin-bottom: 4px;
      flex-wrap: wrap;
    }
    .ai-finder-ex-name {
      font-size: 0.96rem;
      font-weight: bold;
      color: #6ee7b7;
    }
    .ai-finder-target {
      font-size: 0.76rem;
      color: #fde68a;
      margin-bottom: 4px;
    }
    .ai-finder-motion {
      font-size: 0.75rem;
      color: #9ca3af;
      margin-bottom: 6px;
    }
    .ai-finder-points {
      padding-left: 16px;
      font-size: 0.78rem;
      color: #e5e7eb;
      margin-bottom: 6px;
    }
    .ai-finder-ng {
      font-size: 0.76rem;
      color: #f87171;
      margin-bottom: 8px;
    }
    .ai-apply-btn {
      width: 100%;
      background: rgba(16, 185, 129, 0.2);
      color: #6ee7b7;
      border: 1px solid rgba(16, 185, 129, 0.55);
      border-radius: 6px;
      padding: 7px;
      font-size: 0.82rem;
      font-weight: bold;
      cursor: pointer;
    }
    .ai-assist-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.38);
      border-radius: 8px;
      padding: 8px 10px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    .ai-assist-status {
      font-size: 0.76rem;
      color: #6ee7b7;
      flex: 1;
      min-width: 150px;
    }
    .ai-fill-btn {
      background: rgba(16, 185, 129, 0.22);
      color: #6ee7b7;
      border: 1px solid rgba(16, 185, 129, 0.6);
      border-radius: 6px;
      padding: 5px 10px;
      font-size: 0.76rem;
      font-weight: bold;
      white-space: nowrap;
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  const modalTitle = modalBox.querySelector('.modal-title');
  const finderWrapper = document.createElement('div');
  finderWrapper.innerHTML = `
    <div class="ai-mode-switch">
      <button type="button" class="ai-mode-btn active" id="ai-tab-direct">✍️ 種目名から追加</button>
      <button type="button" class="ai-mode-btn" id="ai-tab-finder">🔍 動き・効く場所から探す</button>
    </div>
    <div class="ai-finder-box hidden" id="ai-finder-box">
      <div class="ai-finder-title">🤖 部位と「動き・効くところ」から種目名＆注意ポイントを検索</div>
      <div class="form-group" style="margin-bottom: 8px;">
        <label for="ai-finder-part">① 鍛える部位を選択</label>
        <select id="ai-finder-part">
          <option value="all">すべての部位から探す</option>
          <option value="chest">胸</option>
          <option value="back">背中</option>
          <option value="shoulder">肩</option>
          <option value="leg">脚</option>
          <option value="arm">腕</option>
          <option value="abs">腹筋</option>
          <option value="treadmill">トレッドミル</option>
          <option value="other">その他</option>
        </select>
      </div>
      <div class="form-group" style="margin-bottom: 6px;">
        <label for="ai-finder-query">② どんな動き？どこに効く？（自由入力）</label>
        <input type="text" id="ai-finder-query" placeholder="例：ダンベルを横に上げる、前ももを伸ばす">
      </div>
      <div class="ai-hint-chips" id="ai-hint-chips"></div>
      <button type="button" class="primary-btn" id="ai-finder-search-btn" style="padding: 9px; font-size: 0.88rem;">🔍 種目名と注意ポイントを調べる</button>
      <div class="ai-finder-results" id="ai-finder-results"></div>
    </div>
  `;
  modalTitle.insertAdjacentElement('afterend', finderWrapper);

  const pointsGroup = pointsTextarea.closest('.form-group');
  const assistBar = document.createElement('div');
  assistBar.className = 'ai-assist-bar';
  assistBar.innerHTML = `
    <span class="ai-assist-status" id="ai-assist-status">✨ ポイント・NGが空欄なら、追加時にAIが自動判別して入力します</span>
    <button type="button" class="ai-fill-btn" id="ai-fill-now-btn">✨ 今すぐ自動入力</button>
  `;
  pointsGroup.insertAdjacentElement('beforebegin', assistBar);

  const tabDirect = document.getElementById('ai-tab-direct');
  const tabFinder = document.getElementById('ai-tab-finder');
  const finderBox = document.getElementById('ai-finder-box');
  const finderPart = document.getElementById('ai-finder-part');
  const finderQuery = document.getElementById('ai-finder-query');
  const hintChipsEl = document.getElementById('ai-hint-chips');
  const finderSearchBtn = document.getElementById('ai-finder-search-btn');
  const finderResultsEl = document.getElementById('ai-finder-results');
  const assistStatusEl = document.getElementById('ai-assist-status');
  const fillNowBtn = document.getElementById('ai-fill-now-btn');

  function setAddTab(mode) {
    const isFinder = mode === 'finder';
    tabDirect.classList.toggle('active', !isFinder);
    tabFinder.classList.toggle('active', isFinder);
    finderBox.classList.toggle('hidden', !isFinder);
    if (isFinder) {
      renderHintChips();
      finderQuery.focus();
    }
  }

  tabDirect.addEventListener('click', () => setAddTab('direct'));
  tabFinder.addEventListener('click', () => setAddTab('finder'));

  function renderHintChips() {
    const hints = PART_HINTS[finderPart.value] || PART_HINTS.all;
    hintChipsEl.innerHTML = hints.map(h =>
      `<button type="button" class="ai-hint-chip" data-hint="${esc(h)}">${esc(h)}</button>`
    ).join('');
    hintChipsEl.querySelectorAll('.ai-hint-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        finderQuery.value = btn.dataset.hint;
        runFinderSearch();
      });
    });
  }

  function runFinderSearch() {
    const results = searchExercisesByMotion(finderPart.value, finderQuery.value);
    if (results.length === 0) {
      finderResultsEl.innerHTML = '<p class="empty-msg">近い種目が見つかりませんでした。「横に上げる」「お尻」「前もも」など短い言葉で試してみてください。</p>';
      return;
    }

    finderResultsEl.innerHTML = results.map(({ item }, idx) => `
      <div class="ai-finder-card">
        <div class="ai-finder-card-head">
          <span class="ai-finder-ex-name">${esc(item.name)}</span>
          <span class="badge">${esc(PART_LABELS[item.part] || item.part)}</span>
        </div>
        <div class="ai-finder-target">🎯 効くところ：${esc(item.target)}</div>
        <div class="ai-finder-motion">動き：${esc(item.motion)}</div>
        <ul class="ai-finder-points">
          ${item.points.map(p => `<li>${esc(p)}</li>`).join('')}
        </ul>
        <div class="ai-finder-ng">NG：${esc(item.ng)}</div>
        <button type="button" class="ai-apply-btn" data-idx="${idx}">✅ この種目とポイントをフォームに反映する</button>
      </div>
    `).join('');

    finderResultsEl.querySelectorAll('.ai-apply-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const selected = results[Number(btn.dataset.idx)].item;
        partSelect.value = selected.part;
        nameInput.value = selected.name;
        pointsTextarea.value = selected.points.join('\n');
        ngInput.value = selected.ng;
        assistStatusEl.textContent = `✨ 「${selected.name}」と注意ポイント・NGを反映しました`;
        setAddTab('direct');
      });
    });
  }

  finderPart.addEventListener('change', () => {
    renderHintChips();
    runFinderSearch();
  });
  finderSearchBtn.addEventListener('click', runFinderSearch);
  finderQuery.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runFinderSearch();
    }
  });

  function refreshAssistStatus() {
    const val = nameInput.value.trim();
    if (!val) {
      assistStatusEl.textContent = '✨ ポイント・NGが空欄なら、追加時にAIが自動判別して入力します';
      return;
    }
    const inferred = inferExerciseDetails(val, partSelect.value);
    if (inferred) {
      assistStatusEl.textContent = inferred.source === 'exact'
        ? `✨ 「${inferred.matchedName}」を判別済み（空欄ならポイント・NGを自動入力）`
        : '✨ 動作パターンを判別済み（空欄ならポイント・NGを自動入力）';
    } else {
      assistStatusEl.textContent = '※ この種目名は自動判別対象外です（必要なら手動で入力してください）';
    }
  }

  nameInput.addEventListener('input', refreshAssistStatus);
  partSelect.addEventListener('change', refreshAssistStatus);

  fillNowBtn.addEventListener('click', () => {
    const val = nameInput.value.trim();
    if (!val) {
      alert('先に種目名を入力してください（わからない場合は上の「🔍 動き・効く場所から探す」を使えます）');
      nameInput.focus();
      return;
    }
    const inferred = inferExerciseDetails(val, partSelect.value);
    if (!inferred) {
      alert('この種目名からは自動判別できませんでした。上の「🔍 動き・効く場所から探す」で近い種目を調べるか、手動で入力してください。');
      return;
    }
    if (inferred.source === 'exact' && inferred.suggestedPart) {
      partSelect.value = inferred.suggestedPart;
    }
    pointsTextarea.value = inferred.points.join('\n');
    ngInput.value = inferred.ng;
    assistStatusEl.textContent = `✨ 「${inferred.matchedName}」のポイント・NGを入力しました（自由に編集OK）`;
  });

  submitBtn.addEventListener('click', () => {
    const name = nameInput.value.trim();
    if (!name) return;

    const pointsEmpty = pointsTextarea.value.trim() === '';
    const ngEmpty = ngInput.value.trim() === '';
    if (!pointsEmpty && !ngEmpty) return;

    const inferred = inferExerciseDetails(name, partSelect.value);
    if (!inferred) return;

    if (pointsEmpty) pointsTextarea.value = inferred.points.join('\n');
    if (ngEmpty) ngInput.value = inferred.ng;
  }, true);

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      setAddTab('direct');
      finderPart.value = partSelect.value || 'all';
      finderQuery.value = '';
      finderResultsEl.innerHTML = '';
      renderHintChips();
      refreshAssistStatus();
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initExerciseAI);
} else {
  initExerciseAI();
}