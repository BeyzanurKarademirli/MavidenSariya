// Gönül sözleri: isteyenin açıp baktığı ayrı bölüm (ana kısım ayet ve hadistir).
//
// Her söz, atfedildiği eserin metninde görülerek alınmıştır:
//  - Yunus Emre: Dîvân, Abdülbâki Gölpınarlı neşri (şiirler aslından, sadeleştirilmeden)
//  - Mevlânâ: Mesnevî, Farsça metin (ganjoor.net); buradaki Türkçe anlamı özetler
//  - İbn Atâullah el-İskenderî: el-Hikemü'l-Atâiyye, Arapça metin (OpenITI); Türkçe anlamı özetler
//  - Kuşeyrî: er-Risâle, Arapça metin (OpenITI); ilk sûfîlerin sözleri buradan, Türkçe anlamı özetler
//  - Niyâzî-i Mısrî, Hacı Bayrâm-ı Velî, Erzurumlu İbrahim Hakkı: bilinen şiirleri (eserin kendi
//    baskısından değil, ikincil kaynaktan karşılaştırıldı)
// Kaynağı bulunamayan yaygın sözler ("Ne olursan ol yine gel", "Yaratılanı severiz…" gibi) alınmadı.

import { MoodId } from './content';

export type Soz = { kim: string; eser: string; metin: string; siir: boolean; haller: MoodId[] };

const s = (kim: string, eser: string, siir: boolean) => (haller: string, metin: string): Soz => ({
  kim, eser, siir, metin, haller: haller.split(' ') as MoodId[],
});

const yunus = s('Yunus Emre', 'Dîvân', true);
const misri = s('Niyâzî-i Mısrî', 'Dîvân', true);
const bayram = s('Hacı Bayrâm-ı Velî', 'Şiirleri', true);
const hakki = s('Erzurumlu İbrahim Hakkı', 'Tefvîznâme', true);
const mesnevi = (defter: string) => s('Mevlânâ', `Mesnevî, ${defter}. defter`, false);
const hikem = s('İbn Atâullah el-İskenderî', 'Hikem', false);
const risale = (kim: string) => s(kim, 'Kuşeyrî, Risâle', false);

export const SOZLER: Soz[] = [
  yunus('ask sefkat', 'İşitin ey yârenler, aşk bir güneşe benzer\nAşkı olmayan kişi misâli taşa benzer'),
  yunus('ask sevk karsiliksiz', 'Aşkın aldı benden beni, bana seni gerek seni\nBen yanarım dün ü günü, bana seni gerek seni'),
  yunus('huzur kiskanclik guc', 'Ne varlığa sevinirim, ne yokluğa yerinirim\nAşkın ile avunurum, bana seni gerek seni'),
  yunus('varolus yas', 'Dünyâya gelen geçer, bir bir şerbetin içer\nBu bir köprüdür geçer, câhiller onu bilmez'),
  yunus('dostluk affetme nese aile', 'Gelin tanşık edelim, iş kolayın tutalım\nSevelim sevilelim, dünyâya kimse kalmaz'),
  yunus('kirginlik ofke sefkat ihanet', 'Gönül Çalab’ın tahtı, gönüle Çalab baktı\nİki cihan bedbahtı, kim gönül yıkar ise'),
  yunus('ofke', 'Derviş gönülsüz gerektir, sövene dilsiz gerektir\nDövene elsiz gerektir, arada ağyar gerekmez'),
  yunus('nostalji varolus', 'Geldi geçti ömrüm benim, şol yel esip geçmiş gibi\nHele bana şöyle gelir, şol göz açıp yitmiş gibi'),
  yunus('yas', 'Bu dünyada bir nesneye yanar içim, göynür özüm\nYiğit iken ölenlere, gök ekini biçmiş gibi'),
  yunus('yas', 'Ten fânidir, can ölmez; gidenler gene gelmez\nÖlür ise ten ölür, canlar ölesi değil'),
  yunus('sefkat aile', 'Bir hastaya vardın ise, bir içim su verdin ise\nYarın anda sana gele, Hak şarabın içmiş gibi'),
  yunus('sezgi arayis', 'İlim ilim bilmektir, ilim kendin bilmektir\nSen kendini bilmezsin, ya nice okumaktır'),
  yunus('gurbet', 'Doğalı bağrımı doğradı gurbet\nSızar tamar ciğer kanı damardan'),
  yunus('ayrilik ozlem gurbet', 'Harâmî gibi yoluma arkırı inen karlı dağ\nBen yârimden ayrı düştüm, sen yolumu bağlar mısın'),
  yunus('huzun ozlem', 'Karlı dağların başında salkım salkım olan bulut\nSaçın çözüp benim için yaşın yaşın ağlar mısın'),
  yunus('hayranlik nese hayal', 'Her bir çiçek bin nâz ile öğer Hakk’ı niyâz ile\nBu kuşlar hoş âvâz ile ol pâdişâhı zikreder'),
  yunus('affetme dostluk cosku', 'Beri gel barışalım, yad isen bilişelim\nAtımız eyerlendi, eştik elhamdülillâh'),
  yunus('cosku sukur nese ozgurluk', 'Dirildik pınar olduk, irkildik ırmak olduk\nAktık denize daldık, taştık elhamdülillâh'),
  yunus('kaygi tevekkul', 'Dün ü gün kaygılar yersin, n’ideyim yoksulum dersin\nOl cömerttir rızkın verir, kaygı yemek nendir senin'),
  yunus('karsiliksiz', 'Ağlamak gülmek âşıka, dirilmek ölmek âşıka\nKahr ile lûtfu bir bilir, bilmez melûl olduğunu'),
  yunus('hayal ozlem karsiliksiz', 'Mecnun oluban yürürüm, ol yâri düşte görürüm\nUyanıp melûl olurum, gel gör beni aşk n’eyledi'),
  yunus('gurbet arayis yalnizlik', 'Ben yürürüm ilden ile, şeyh sorarım dilden dile\nGurbette hâlim kim bile, gel gör beni aşk n’eyledi'),
  yunus('yalnizlik arayis bosluk', 'Hak cihâna doludur, kimsene Hakk’ı bilmez\nOnu sen senden iste, o senden ayrı olmaz'),

  mesnevi('I')('ozlem gurbet ayrilik arayis', 'Aslından uzak düşen herkes, yeniden kavuşacağı zamanı arar.'),
  mesnevi('I')('dostluk aile', 'Aynı gönülden olmak, aynı dilden olmaktan iyidir.'),
  mesnevi('I')('isyan', 'Allah’tan edep dileyelim; edebi olmayan, Rabbin lütfundan mahrum kalır.'),
  mesnevi('II')('ask aile', 'Sevgiyle acılar tatlanır, sevgiyle bakır altına döner.'),
  mesnevi('II')('sezgi kaygi hayal', 'Kardeşim, sen düşüncenden ibaretsin; geri kalanın kemik ve sinirdir.'),
  mesnevi('II')('affetme dostluk', 'Sen kavuşturmaya mı geldin, yoksa ayırmaya mı?'),
  mesnevi('II')('yorgunluk sabir umutsuzluk', 'Dert bir hazinedir, içinde rahmetler saklıdır. Kabuk soyulunca öz tazelenir.'),
  mesnevi('III')('arayis sevk cosku', 'Suyu arama, susuzluğu bul; o zaman su her yandan coşar.'),
  mesnevi('III')('umut umutsuzluk', 'Umutsuzluktan sonra nice umutlar, karanlıktan sonra nice güneşler vardır.'),
  mesnevi('III')('umutsuzluk umut', 'Peygamberler dedi ki: Umutsuzluk kötüdür; Yaradan’ın lütfu ve rahmeti sınırsızdır.'),
  mesnevi('III')('sabir yorgunluk', 'Hak yüz binlerce iksir yarattı; insan, sabır gibi bir iksir görmedi.'),
  mesnevi('III')('huzun ayrilik', 'Gamı görünce onu aşkla kucakla.'),
  mesnevi('IV')('umutsuzluk korku bosluk umut', 'Umudunu kesme; Hak dileyince gökten ışık bir anda erişir.'),
  mesnevi('V')('huzun pismanlik', 'Bulut ağlamayınca çimen güler mi? Çocuk ağlamayınca süt coşar mı?'),
  mesnevi('V')('huzun kaygi varolus bosluk', 'Bu beden bir misafirhanedir; her sabah koşa koşa yeni bir misafir gelir.'),
  mesnevi('V')('ofke guc', 'Öfkeyi ve hırsı bırakmak yiğitliktir, peygamberlerden kalma bir damardır.'),

  hikem('umutsuzluk sabir kararsizlik', 'Israrla dua ettiğin hâlde karşılığın gecikmesi seni umutsuzluğa düşürmesin. O karşılık vermeyi üstlenmiştir; ama senin seçtiğinle değil, senin için seçtiğiyle; senin istediğin vakitte değil, dilediği vakitte.'),
  hikem('kaygi tevekkul yorgunluk kararsizlik huzur', 'Her şeyi planlama derdinden kendini dinlendir. Başkasının senin yerine üstlendiği işi sen yüklenme.'),
  hikem('yalnizlik huzur hayal sezgi', 'Kalbe, tefekkür meydanına açılan bir yalnızlık kadar iyi gelen bir şey yoktur.'),
  hikem('yalnizlik bosluk', 'Seni insanlardan soğuttuğunda bil ki, sana kendi yakınlığının kapısını açmak ister.'),
  hikem('guc kiskanclik', 'Varlığını bilinmezlik toprağına göm. Gömülmeden biten şey olgunlaşmaz.'),
  hikem('ozgurluk kiskanclik karsiliksiz', 'Umudunu kestiğin şeyden hürsün, göz diktiğin şeyin kulusun.'),
  hikem('ozgurluk ask', 'Neyi sevdiysen onun kulu oldun. O ise başkasına kul olmanı istemez.'),
  hikem('sukur nese aile', 'Nimete şükretmeyen, onu kaybetmeyi göze almıştır. Şükreden ise onu sağlam bir bağla bağlamıştır.'),
  hikem('pismanlik umutsuzluk', 'Günahın gözünde, Allah hakkında iyi düşünmene engel olacak kadar büyümesin. Rabbini tanıyan, O’nun cömertliği yanında günahını küçük görür.'),
  hikem('pismanlik guc', 'İnsanı alçakgönüllü ve muhtaç kılan bir hata, onu kibirlendiren bir ibadetten hayırlıdır.'),
  hikem('karsiliksiz ayrilik kararsizlik', 'Bazen verir, aslında mahrum etmiştir; bazen mahrum eder, aslında vermiştir.'),
  hikem('huzun ihanet isyan', 'Bu dünyada oldukça sıkıntıların çıkmasına şaşma.'),
  hikem('yas tevekkul korku', 'Belayı verenin O olduğunu bilmen acını hafifletsin. Takdiriyle seni karşılayan, seni hep güzel seçimlerine alıştırandır.'),
  hikem('ihanet kirginlik', 'İnsanların eliyle incinmen, onlara yaslanıp kalmayasın diyedir.'),
  hikem('bosluk huzur kaygi', 'Seni ferahlattı ki darlıkta kalmayasın; daralttı ki ferahlıkta takılıp kalmayasın.'),
  hikem('umut cosku', 'Umut, yanında çaba olandır; çabası yoksa kuru bir temennidir.'),
  hikem('ayrilik bosluk sevk', 'Seni kaybeden ne buldu? Seni bulan ne kaybetti?'),
  hikem('sezgi arayis', 'İçinde gizli kalan kusurları görmeye çalışman, senden gizlenen gaybı görmeye çalışmandan hayırlıdır.'),
  hikem('dostluk ihanet', 'Hâli seni ayağa kaldırmayan, sözü seni Allah’a götürmeyen kimseyle arkadaşlık etme.'),
  hikem('hayranlik nostalji', 'Varlığın dışı aldanış, içi ibrettir. Nefis dışındaki süse bakar, kalp içindeki ibrete.'),
  hikem('nostalji pismanlik', 'Ömründen geçip gidenin yerine konacak bir şey yoktur; elinde kalana ise paha biçilmez.'),
  hikem('sevk yorgunluk', 'Kalbin Allah’la değil diye zikri bırakma. O’nu hiç anmamak, dalgın anmaktan daha ağır bir gaflettir.'),

  risale('Cüneyd-i Bağdâdî')('sabir yas', 'Sabır, yüzünü ekşitmeden acıyı yudumlamaktır.'),
  risale('Cüneyd-i Bağdâdî')('sukur', 'Şükür, kendini nimete lâyık görmemendir.'),
  risale('Cüneyd-i Bağdâdî')('sefkat isyan guc', 'Yiğitlik, kimseyi incitmemek ve elindekini vermektir.'),
  risale('Cüneyd-i Bağdâdî')('kirginlik ofke ihanet', 'Sûfî toprak gibidir: Üzerine her çirkin şey atılır, ondan yalnızca güzel şeyler çıkar.'),
  risale('Fudayl bin İyâz')('affetme kirginlik dostluk', 'Yiğitlik, kardeşlerinin hatalarını bağışlamaktır.'),
  risale('Ebû Ali ed-Dekkâk')('tevekkul yas sabir isyan', 'Rıza, belayı hissetmemek değildir; hükme itiraz etmemektir.'),
  risale('Sehl et-Tüsterî')('tevekkul', 'Tevekkül, kalbin başka hiçbir bağ olmadan Allah ile yaşamasıdır.'),
  risale('Ebû Ali er-Rûzbârî')('korku umut', 'Korku ile umut, kuşun iki kanadı gibidir. İkisi denk olunca kuş düzgün uçar.'),
  risale('Ebû Hafs')('korku sezgi', 'Korku kalbin kandilidir; içindeki iyiyi de kötüyü de onunla görürsün.'),
  risale('Râbia el-Adeviyye')('umutsuzluk umut pismanlik', '“Kapıyı çalmaya devam edene kapı açılır” diyene şöyle dedi: “Bu kapı ne zaman kapandı ki açılsın?”'),
  risale('Râbia el-Adeviyye')('pismanlik', '“Çok günahım var, tövbe etsem kabul eder mi?” diye sorana dedi ki: “Hayır, O sana yöneldiği için tövbe edersin.”'),
  risale('Zünnûn-ı Mısrî')('kiskanclik', 'Kanaat eden, çağının insanlarından yana rahat eder.'),
  risale('Kuşeyrî')('ozgurluk isyan', 'Hürriyetin hakikati, kulluğun olgunluğundadır.'),
  risale('Kuşeyrî’nin aktardığı bir beyit')('ozlem gurbet', 'Ey ayrılığın uzunluğundan, özleminden yakınan; sabret, belki yarın sevdiğine kavuşursun.'),
  risale('Hâris el-Muhâsibî')('ask', 'Sevgi, bütün varlığınla yönelmen, sevdiğini kendine tercih etmen, sonra da sevgide eksik kaldığını bilmendir.'),
  risale('Ebû Osman el-Hîrî')('dostluk karsiliksiz kirginlik', 'Seni ancak kusursuzken seven kimseyle arkadaşlık etme.'),

  misri('huzun arayis karsiliksiz kaygi', 'Derman arardım derdime, derdim bana derman imiş\nBürhan sorardım aslıma, aslım bana bürhan imiş'),
  misri('ozlem arayis bosluk sezgi', 'Sağ u solu gözler idim, dost yüzünü görsem deyu\nBen taşrada arar iken, ol can içinde can imiş'),
  bayram('varolus sezgi', 'Bilmek istersen seni, can içre ara canı\nGeç canından bul anı, sen seni bil sen seni'),
  bayram('varolus hayranlik', 'Nâgihân ol şâra vardım, anı ben yapılır gördüm\nBen dahi bile yapıldım, taş u toprak arasında'),
  hakki('tevekkul kararsizlik kaygi huzur', 'Hak şerleri hayr eyler, zannetme ki gayr eyler\nÂrif anı seyr eyler\nMevlâ görelim neyler, neylerse güzel eyler'),
];

/** Seçili hâllerin sözleri: hâller sırayla karıştırılır, aynı söz iki kez gelmez. */
export function sozlerFor(moods: MoodId[]): { soz: Soz; mood: MoodId }[] {
  const listeler = moods.map((mood) => SOZLER.filter((x) => x.haller.includes(mood)).map((soz) => ({ soz, mood })));
  const out: { soz: Soz; mood: MoodId }[] = [];
  for (let i = 0; i < Math.max(0, ...listeler.map((l) => l.length)); i++)
    for (const l of listeler) if (l[i] && !out.some((o) => o.soz === l[i].soz)) out.push(l[i]);
  return out;
}
