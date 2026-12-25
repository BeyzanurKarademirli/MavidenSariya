import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MoodId, MOODS } from './content';
import { Soz, sozlerFor } from './sozler';
import { mix, Theme } from './theme';

// Deri ciltli, altın yaldızlı üç boyutlu kitap: kapağı açılır, yaprakları sırttan dönerek çevrilir.

type Girdi = { soz: Soz; mood: MoodId };

function Sayfa({ g, no, toplam, cok }: { g: Girdi; no: number; toplam: number; cok: boolean }) {
  return (
    <LinearGradient colors={['#CDB78C', '#EBDDBB', '#F6ECD2', '#F1E4C5', '#E2D0A6']} locations={[0, 0.09, 0.4, 0.82, 1]} start={{ x: 0, y: 0.4 }} end={{ x: 1, y: 0.6 }} style={s.sayfa}>
      <View style={s.cerceve}>
        <Text style={s.hal}>{cok ? MOODS[g.mood].label.toLocaleUpperCase('tr-TR') : '❦'}</Text>
        <ScrollView contentContainerStyle={s.metinKutu} showsVerticalScrollIndicator={false}>
          <Text style={[s.metin, g.soz.siir && s.siir]}>{g.soz.metin}</Text>
        </ScrollView>
        <View style={s.cizgi} />
        <Text style={s.kim}>{g.soz.kim}</Text>
        <Text style={s.eser}>
          {g.soz.eser}
          {g.soz.siir ? '' : ' · anlamı'}
        </Text>
        <Text style={s.no}>{no} / {toplam}</Text>
      </View>
    </LinearGradient>
  );
}

export function Sozler({ visible, moods, theme, onClose }: { visible: boolean; moods: MoodId[]; theme: Theme; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const key = moods.join();
  const liste = useMemo(() => sozlerFor(key.split(',') as MoodId[]), [key]);
  const [no, setNo] = useState(0);
  const [donen, setDonen] = useState<{ no: number; geri: boolean } | null>(null);
  const kapak = useRef(new Animated.Value(0)).current;
  const yaprak = useRef(new Animated.Value(0)).current;
  const salinim = useRef(new Animated.Value(0)).current;
  const az = useRef(false); // "hareketi azalt" açıksa çevirme animasyonu yapılmaz

  const w = Math.min(width - 56, 360);
  const h = Math.min(height * 0.6, 500);

  useEffect(() => {
    if (!visible) return;
    setNo(0);
    setDonen(null);
    kapak.setValue(0);
    salinim.setValue(0);
    let iptal = false;
    const dongu = Animated.loop(
      Animated.sequence([
        Animated.timing(salinim, { toValue: 1, duration: 3800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(salinim, { toValue: 0, duration: 3800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((r) => {
        if (iptal) return;
        az.current = r;
        if (r) return kapak.setValue(1);
        Animated.timing(kapak, { toValue: 1, duration: 1300, delay: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
        dongu.start();
      });
    return () => {
      iptal = true;
      dongu.stop();
      kapak.stopAnimation();
      yaprak.stopAnimation();
    };
  }, [visible, key, kapak, salinim, yaprak]);

  const cevir = (yon: 1 | -1) => {
    if (donen || liste.length < 2) return;
    const yeni = (no + yon + liste.length) % liste.length;
    if (az.current) return setNo(yeni);
    const geri = yon < 0;
    // İleri: eski yaprak döner, altından yenisi çıkar. Geri: önceki yaprak yerine döner.
    yaprak.setValue(geri ? 1 : 0);
    setDonen({ no: geri ? yeni : no, geri });
    if (!geri) setNo(yeni);
    Animated.timing(yaprak, { toValue: geri ? 0 : 1, duration: 850, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
      if (!finished) return;
      if (geri) setNo(yeni);
      setDonen(null);
    });
  };

  const don = (v: Animated.Value) => ({
    transformOrigin: 'left center' as const,
    transform: [{ perspective: 1300 }, { rotateY: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-178deg'] }) }],
  });
  // Yaprak yarıyı geçince sola (ekran dışına) yatar; orada solarak kaybolur
  const sol = (v: Animated.Value) => v.interpolate({ inputRange: [0, 0.62, 1], outputRange: [1, 1, 0] });
  const deri = mix(moods.length ? MOODS[moods[0]].color : '#6B2F3A', '#1A0D08', 0.55);
  const deriAcik = mix(deri, '#FFFFFF', 0.16);
  const deriKoyu = mix(deri, '#000000', 0.45);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <LinearGradient colors={[mix(theme.gradient[1], '#000000', 0.35), '#07090D']} style={s.zemin}>
        <View style={s.ust}>
          <View style={{ flex: 1 }}>
            <Text style={[s.baslik, { color: theme.text }]}>Gönül sözleri</Text>
            <Text style={[s.alt, { color: theme.sub }]}>{moods.map((id) => MOODS[id].label).join(' · ')}</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={14} accessibilityRole="button">
            <Text style={{ color: theme.accent, fontSize: 16, fontWeight: '700' }}>Kapat</Text>
          </Pressable>
        </View>

        <View style={s.sahne}>
          <Animated.View
            style={{
              width: w,
              height: h,
              transform: [
                { perspective: 1300 },
                { rotateX: salinim.interpolate({ inputRange: [0, 1], outputRange: ['7deg', '4deg'] }) },
                { rotateY: salinim.interpolate({ inputRange: [0, 1], outputRange: ['-5deg', '-1deg'] }) },
                { translateY: salinim.interpolate({ inputRange: [0, 1], outputRange: [3, -3] }) },
              ],
            }}
          >
            {/* Arka kapak, gölge ve sayfa kalınlığı */}
            <LinearGradient colors={[deriKoyu, deri, deriKoyu]} style={[s.arka, { shadowColor: '#000' }]} />
            {[5, 4, 3, 2, 1].map((i) => (
              <View key={i} style={[s.kenar, { right: -i * 1.6, bottom: -i * 1.6, backgroundColor: i % 2 ? '#C9A24E' : '#E9D9AE' }]} />
            ))}

            {liste[no] && <Sayfa g={liste[no]} no={no + 1} toplam={liste.length} cok={moods.length > 1} />}

            {donen && (
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, don(yaprak), { opacity: sol(yaprak) }]}>
                <Sayfa g={liste[donen.no]} no={donen.no + 1} toplam={liste.length} cok={moods.length > 1} />
                {/* Dönerken yaprağın üzerine düşen gölge */}
                <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#2A1A08', opacity: yaprak.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.5, 0.75] }) }]} />
              </Animated.View>
            )}

            {/* Ön kapak */}
            <Animated.View pointerEvents="none" style={[s.kapak, don(kapak), { opacity: sol(kapak) }]}>
              <LinearGradient colors={[deriKoyu, deriAcik, deri, deri, deriKoyu]} locations={[0, 0.07, 0.16, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.35 }} style={s.kapakYuz}>
                <View style={s.yaldiz}>
                  <View style={s.yaldizIc}>
                    <Text style={s.motif}>❁</Text>
                    <Text style={s.kapakYazi}>GÖNÜL{'\n'}SÖZLERİ</Text>
                    <Text style={[s.motif, { fontSize: 20 }]}>❦</Text>
                  </View>
                </View>
              </LinearGradient>
            </Animated.View>
          </Animated.View>
        </View>

        <View style={s.tuslar}>
          <Pressable onPress={() => cevir(-1)} style={({ pressed }) => [s.tus, { borderColor: theme.cardBorder, opacity: pressed ? 0.6 : 1 }]} accessibilityRole="button">
            <Text style={[s.tusYazi, { color: theme.text }]}>‹  Önceki</Text>
          </Pressable>
          <Pressable onPress={() => cevir(1)} style={({ pressed }) => [s.tus, { borderColor: 'transparent', backgroundColor: theme.accentSolid, opacity: pressed ? 0.6 : 1 }]} accessibilityRole="button">
            <Text style={[s.tusYazi, { color: '#fff' }]}>Sayfayı çevir  ›</Text>
          </Pressable>
        </View>
        <Text style={[s.not, { color: theme.faint }]}>
          Bunlar ayet ya da hadis değil, tasavvuf büyüklerinin sözleridir. Şiirler aslındandır; “anlamı” yazanlar Arapça ya da Farsça aslından özetlenmiştir.
        </Text>
      </LinearGradient>
    </Modal>
  );
}

const MUREKKEP = '#3A2612';
const s = StyleSheet.create({
  zemin: { flex: 1, paddingTop: 54, paddingBottom: 26 },
  ust: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22 },
  baslik: { fontSize: 24, fontWeight: '800' },
  alt: { fontSize: 13.5, marginTop: 2 },
  sahne: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  arka: { position: 'absolute', top: -9, bottom: -13, left: -7, right: -14, borderRadius: 10, elevation: 18, shadowOpacity: 0.6, shadowRadius: 26, shadowOffset: { width: 10, height: 20 } },
  kenar: { position: 'absolute', top: 2, left: 2, borderRadius: 4 },
  sayfa: { ...StyleSheet.absoluteFill, borderTopRightRadius: 5, borderBottomRightRadius: 5, padding: 14, paddingLeft: 26 },
  cerceve: { flex: 1, borderWidth: 1, borderColor: 'rgba(150,108,40,0.5)', borderRadius: 3, paddingHorizontal: 14, paddingVertical: 16, alignItems: 'center' },
  hal: { color: '#8F6420', fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  metinKutu: { flexGrow: 1, justifyContent: 'center', paddingVertical: 12 },
  metin: { color: MUREKKEP, fontSize: 19, lineHeight: 29, textAlign: 'center' },
  siir: { fontStyle: 'italic' },
  cizgi: { width: 46, height: 1.5, backgroundColor: '#B98A35', marginBottom: 10 },
  kim: { color: MUREKKEP, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  eser: { color: '#6E5230', fontSize: 12.5, marginTop: 2, textAlign: 'center' },
  no: { color: '#7A5E38', fontSize: 11.5, marginTop: 10 },
  kapak: { position: 'absolute', top: -9, bottom: -13, left: -7, right: -14 },
  kapakYuz: { flex: 1, borderRadius: 10, padding: 18, paddingLeft: 34 },
  yaldiz: { flex: 1, borderWidth: 2, borderColor: '#C9A24E', borderRadius: 6, padding: 6 },
  yaldizIc: { flex: 1, borderWidth: 1, borderColor: 'rgba(233,205,130,0.6)', borderRadius: 4, alignItems: 'center', justifyContent: 'center', gap: 18 },
  motif: { color: '#E3C272', fontSize: 46, textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  kapakYazi: { color: '#EBCF87', fontSize: 27, lineHeight: 38, fontWeight: '700', letterSpacing: 5, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.75)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 },
  tuslar: { flexDirection: 'row', justifyContent: 'center', gap: 12, paddingHorizontal: 20 },
  tus: { borderWidth: 1, borderRadius: 26, paddingVertical: 13, paddingHorizontal: 22 },
  tusYazi: { fontSize: 15, fontWeight: '700' },
  not: { fontSize: 11.5, lineHeight: 16, textAlign: 'center', marginTop: 14, marginHorizontal: 30 },
});
