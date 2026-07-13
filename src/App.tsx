import React, { useState, useEffect } from 'react';
import {
  Activity,
  Droplet,
  Wind,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Settings,
  FileText,
  BarChart2,
} from 'lucide-react';

const OILS = {
  'palm-olein': {
    id: 'palm-olein',
    name: 'Palm Olein (Sıvı)',
    baseFormationMultiplier: 2.5,
    description:
      'Yüksek DAG içeriği. Kimyasal tetiklenmeye çok açık. Klorür yükü yüksek.',
    viscosity: 'Düşük (Akışkan)',
  },
  'pmf-45': {
    id: 'pmf-45',
    name: 'PMF-45 (Katı)',
    baseFormationMultiplier: 1.5,
    description:
      'Yüksek viskozite ve erime noktası. Durağan sınır tabaka (hotspot) riski yüksek.',
    viscosity: 'Yüksek (Kıvamlı)',
  },
  'pmf-33': {
    id: 'pmf-33',
    name: 'PMF-33 (Akışkan)',
    baseFormationMultiplier: 1.2,
    description:
      'Sıcaklık dalgalanmalarına karşı reaksiyon hızı yüksek. DAG halkalaşma riski.',
    viscosity: 'Orta',
  },
  coconut: {
    id: 'coconut',
    name: 'Coconut Oil (Hindistan Cevizi)',
    baseFormationMultiplier: 0.1,
    description:
      'Kısa zincirli, doymuşluk yüksek ama DAG barındırmaz. GE potansiyeli çok düşük.',
    viscosity: 'Düşük',
  },
};

const App = () => {
  const [selectedOil, setSelectedOil] = useState('palm-olein');
  const [temperature, setTemperature] = useState(210);
  const [flowRate, setFlowRate] = useState(15);
  const [vacuum, setVacuum] = useState(2.0);
  const [inputGE, setInputGE] = useState(150);
  const [input3MCPD, setInput3MCPD] = useState(300);
  const [inputPeroxide, setInputPeroxide] = useState(1.0);

  const [outputGE, setOutputGE] = useState(0);
  const [output3MCPD, setOutput3MCPD] = useState(0);
  const [analysisText, setAnalysisText] = useState('');

  const GE_LIMIT = 1000;
  const MCPD_LIMIT = 2000;

  useEffect(() => {
    calculateOutputs();
  }, [
    selectedOil,
    temperature,
    flowRate,
    vacuum,
    inputGE,
    input3MCPD,
    inputPeroxide,
  ]);

  const calculateOutputs = () => {
    const oil = OILS[selectedOil];
    let warnings = [];

    let tempFactor = 1;
    if (temperature > 200) {
      tempFactor = Math.pow((temperature - 190) / 20, 1.8);
    } else {
      tempFactor = 0.5;
    }

    const nominalFlow = 15;
    let residenceTimeFactor = nominalFlow / flowRate;

    if (selectedOil === 'pmf-45' && flowRate < 14) {
      residenceTimeFactor *= 2.2;
      warnings.push(
        'Kritik Uyarı: PMF-45 yüksek viskoziteli olduğu için mevcut düşük debi kulede sınır tabakalarda bölgesel ısınmaya (hotspot) yol açıyor. Fiziksel tetiklenmeli GE oluşumu hızlandı.'
      );
    }

    let vacuumFactor = 1;
    if (vacuum > 3.0) {
      vacuumFactor = 1 + (vacuum - 3.0) * 0.2;
      warnings.push(
        'Operasyonel Not: Vakum performansı düşük (>3 mbar). Sıyırma işlemi zorlaştığı için partiküller ısıya daha fazla maruz kalıyor.'
      );
    }

    const peroxideFactor = 1 + inputPeroxide * 0.3;
    if (inputPeroxide > 2.0 && temperature > 220) {
      warnings.push(
        'Kimyasal Uyarı: Yüksek giriş peroksit değeri, 220°C üzerinde serbest radikallere ayrılarak hızlı oksidasyona ve sekonder DAG reaksiyonlarına zemin hazırlıyor.'
      );
    }

    if (selectedOil === 'palm-olein' && tempFactor > 1.5) {
      warnings.push(
        "Öncelikli Risk: Palm Olein'deki yüksek giriş DAG içeriği, mevcut sıcaklıkta molekül içi halkalaşarak (epoksit) doğrudan Glisidil Esterlere (GE) dönüşüyor."
      );
    }

    if (selectedOil === 'pmf-33' && temperature > 225) {
      warnings.push(
        'Dikkat: PMF-33 kristal yapısı gereği yüksek sıcaklık dalgalanmalarında anında DAG halkalaşması gösterir. Sıcaklık toleransı aşılıyor.'
      );
    }

    if (selectedOil === 'coconut') {
      warnings.push(
        'Kontrol Vakası: Hindistan Cevizi yağı DAG barındırmadığı ve kısa zincirli doymuş yapıda olduğu için yüksek sıcaklıklarda dahi stabilite gösteriyor. GE artış riski minimal.'
      );
    }

    const baseGEFormation = 120 * oil.baseFormationMultiplier;
    let calculatedGEFormation =
      baseGEFormation *
      tempFactor *
      residenceTimeFactor *
      vacuumFactor *
      peroxideFactor;

    const baseMCPDFormation = 180 * oil.baseFormationMultiplier;
    let calculatedMCPDFormation =
      baseMCPDFormation *
      (tempFactor * 0.6) *
      residenceTimeFactor *
      (1 + inputPeroxide * 0.1);

    setOutputGE(Math.round(inputGE + calculatedGEFormation));
    setOutput3MCPD(Math.round(input3MCPD + calculatedMCPDFormation));

    if (warnings.length === 0) {
      setAnalysisText(
        'Sistem stabil çalışıyor. Seçili yağ için proses parametreleri optimum sınırlar içinde.'
      );
    } else {
      setAnalysisText(warnings.join(' '));
    }
  };

  // Grafik için dinamik ölçekleme sınırları
  const maxGE_Scale = Math.max(1500, outputGE + 200);
  const maxMCPD_Scale = Math.max(3000, output3MCPD + 300);

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#f8fafc',
        color: '#1e293b',
        padding: '16px',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: '1152px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid #e2e8f0',
            paddingBottom: '16px',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '24px',
                fontWeight: 'bold',
                margin: '0',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Activity color="#2563eb" />
              Rafineri Kök Neden Analiz Arayüzü
            </h1>
            <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
              GE ve 3-MCPD Kontaminant Oluşumu Kestirimci Modeli v1.0
            </p>
          </div>
          <div
            style={{
              padding: '4px 12px',
              backgroundColor: '#dbeafe',
              color: '#1e40af',
              fontSize: '12px',
              fontWeight: 'bold',
              borderRadius: '4px',
              border: '1px solid #bfdbfe',
            }}
          >
            Süreç Mühendisliği
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '32px',
          }}
        >
          {/* SOL SÜTUN */}
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
          >
            <div
              style={{
                backgroundColor: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                border: '1px solid #e2e8f0',
              }}
            >
              <h2
                style={{
                  fontSize: '14px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#64748b',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Droplet size={16} /> Ürün Seçimi
              </h2>
              <select
                style={{
                  width: '100%',
                  padding: '8px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '4px',
                  backgroundColor: '#f8fafc',
                  fontSize: '14px',
                  outline: 'none',
                }}
                value={selectedOil}
                onChange={(e) => setSelectedOil(e.target.value)}
              >
                {Object.values(OILS).map((oil) => (
                  <option key={oil.id} value={oil.id}>
                    {oil.name}
                  </option>
                ))}
              </select>
              <p
                style={{
                  fontSize: '12px',
                  color: '#64748b',
                  marginTop: '12px',
                  fontStyle: 'italic',
                  backgroundColor: '#f8fafc',
                  padding: '8px',
                  borderRadius: '4px',
                  border: '1px solid #f1f5f9',
                }}
              >
                Karakteristik: {OILS[selectedOil].description} <br />
                Viskozite: {OILS[selectedOil].viscosity}
              </p>
            </div>

            <div
              style={{
                backgroundColor: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                border: '1px solid #e2e8f0',
              }}
            >
              <h2
                style={{
                  fontSize: '14px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#64748b',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <FileText size={16} /> Girdi Analizleri (Tank)
              </h2>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                <div>
                  <label
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#334155',
                      marginBottom: '4px',
                    }}
                  >
                    Giriş GE (ppb){' '}
                    <span style={{ color: '#64748b' }}>{inputGE}</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="800"
                    step="10"
                    value={inputGE}
                    onChange={(e) => setInputGE(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#334155',
                      marginBottom: '4px',
                    }}
                  >
                    Giriş 3-MCPD (ppb){' '}
                    <span style={{ color: '#64748b' }}>{input3MCPD}</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1500"
                    step="50"
                    value={input3MCPD}
                    onChange={(e) => setInput3MCPD(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#334155',
                      marginBottom: '4px',
                    }}
                  >
                    Giriş Peroksit (meq/kg){' '}
                    <span style={{ color: '#64748b' }}>
                      {inputPeroxide.toFixed(1)}
                    </span>
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="5.0"
                    step="0.1"
                    value={inputPeroxide}
                    onChange={(e) => setInputPeroxide(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'white',
                padding: '20px',
                borderRadius: '8px',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                border: '1px solid #e2e8f0',
              }}
            >
              <h2
                style={{
                  fontSize: '14px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#64748b',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Settings size={16} /> Kule Parametreleri
              </h2>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '20px',
                }}
              >
                <div>
                  <label
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#334155',
                      marginBottom: '4px',
                    }}
                  >
                    Sıcaklık (°C){' '}
                    <span style={{ color: '#64748b' }}>{temperature}°C</span>
                  </label>
                  <input
                    type="range"
                    min="180"
                    max="260"
                    step="1"
                    value={temperature}
                    onChange={(e) => setTemperature(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '10px',
                      color: '#94a3b8',
                      marginTop: '4px',
                    }}
                  >
                    <span>180</span>
                    <span>260</span>
                  </div>
                </div>
                <div>
                  <label
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#334155',
                      marginBottom: '4px',
                    }}
                  >
                    Besleme Debisi (m³/h){' '}
                    <span style={{ color: '#64748b' }}>{flowRate}</span>
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="25"
                    step="1"
                    value={flowRate}
                    onChange={(e) => setFlowRate(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                  <div
                    style={{
                      fontSize: '10px',
                      color: '#94a3b8',
                      marginTop: '4px',
                    }}
                  >
                    Düşük debi kulede kalma süresini uzatır.
                  </div>
                </div>
                <div>
                  <label
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#334155',
                      marginBottom: '4px',
                    }}
                  >
                    Vakum Basıncı (mbar){' '}
                    <span style={{ color: '#64748b' }}>
                      {vacuum.toFixed(1)}
                    </span>
                  </label>
                  <input
                    type="range"
                    min="1.0"
                    max="8.0"
                    step="0.1"
                    value={vacuum}
                    onChange={(e) => setVacuum(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SAĞ SÜTUN */}
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
          >
            {/* Sayısal Özet Kartları */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '16px',
              }}
            >
              <div
                style={{
                  padding: '16px',
                  borderRadius: '8px',
                  border:
                    outputGE >= GE_LIMIT
                      ? '1px solid #fecaca'
                      : '1px solid #a7f3d0',
                  backgroundColor: outputGE >= GE_LIMIT ? '#fef2f2' : '#ecfdf5',
                  color: outputGE >= GE_LIMIT ? '#dc2626' : '#059669',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    opacity: 0.7,
                    marginBottom: '4px',
                  }}
                >
                  Nihai GE Değeri
                </div>
                <div
                  style={{
                    fontSize: '30px',
                    fontWeight: '900',
                    marginBottom: '8px',
                  }}
                >
                  {outputGE}{' '}
                  <span
                    style={{
                      fontSize: '14px',
                      fontWeight: '500',
                      opacity: 0.7,
                    }}
                  >
                    ppb
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                  }}
                >
                  <span>Limit: {GE_LIMIT}</span>
                  {outputGE >= GE_LIMIT ? (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <AlertTriangle size={12} /> Aşım Tespit Edildi
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <CheckCircle2 size={12} /> Uygun
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: '8px',
                  border:
                    output3MCPD >= MCPD_LIMIT
                      ? '1px solid #fecaca'
                      : '1px solid #a7f3d0',
                  backgroundColor:
                    output3MCPD >= MCPD_LIMIT ? '#fef2f2' : '#ecfdf5',
                  color: output3MCPD >= MCPD_LIMIT ? '#dc2626' : '#059669',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    opacity: 0.7,
                    marginBottom: '4px',
                  }}
                >
                  Nihai 3-MCPD Değeri
                </div>
                <div
                  style={{
                    fontSize: '30px',
                    fontWeight: '900',
                    marginBottom: '8px',
                  }}
                >
                  {output3MCPD}{' '}
                  <span
                    style={{
                      fontSize: '14px',
                      fontWeight: '500',
                      opacity: 0.7,
                    }}
                  >
                    ppb
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                  }}
                >
                  <span>Limit: {MCPD_LIMIT}</span>
                  {output3MCPD >= MCPD_LIMIT ? (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <AlertTriangle size={12} /> Aşım Tespit Edildi
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <CheckCircle2 size={12} /> Uygun
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* YENİ EKLENEN ÇUBUK GRAFİK (BAR CHART) */}
            <div
              style={{
                backgroundColor: 'white',
                padding: '24px',
                borderRadius: '8px',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                border: '1px solid #e2e8f0',
              }}
            >
              <h2
                style={{
                  fontSize: '14px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#64748b',
                  marginBottom: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <BarChart2 size={16} /> Grafiksel Risk Analizi
              </h2>

              {/* GE Bar */}
              <div style={{ marginBottom: '32px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    marginBottom: '8px',
                    color: '#334155',
                  }}
                >
                  <span>Glisidil Esterleri (GE)</span>
                  <span
                    style={{
                      color: outputGE >= GE_LIMIT ? '#ef4444' : '#10b981',
                    }}
                  >
                    {outputGE} ppb
                  </span>
                </div>
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '40px',
                    backgroundColor: '#f1f5f9',
                    borderRadius: '6px',
                  }}
                >
                  {/* Limit Çizgisi */}
                  <div
                    style={{
                      position: 'absolute',
                      left: `${(GE_LIMIT / maxGE_Scale) * 100}%`,
                      top: '-20px',
                      bottom: '-8px',
                      width: '2px',
                      backgroundColor: '#64748b',
                      zIndex: 10,
                    }}
                  ></div>
                  <div
                    style={{
                      position: 'absolute',
                      left: `${(GE_LIMIT / maxGE_Scale) * 100}%`,
                      top: '-36px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      color: '#64748b',
                      transform: 'translateX(-50%)',
                    }}
                  >
                    Limit: {GE_LIMIT}
                  </div>

                  {/* Dolgu (Bar) */}
                  <div
                    style={{
                      height: '100%',
                      backgroundColor:
                        outputGE >= GE_LIMIT ? '#ef4444' : '#10b981',
                      borderRadius: '6px',
                      width: `${Math.min(
                        (outputGE / maxGE_Scale) * 100,
                        100
                      )}%`,
                      transition: 'width 0.4s ease-out',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      paddingRight: '8px',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    }}
                  >
                    {outputGE > GE_LIMIT * 0.2 && `${outputGE}`}
                  </div>
                </div>
              </div>

              {/* 3-MCPD Bar */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    marginBottom: '8px',
                    color: '#334155',
                  }}
                >
                  <span>3-MCPD Kontaminantı</span>
                  <span
                    style={{
                      color: output3MCPD >= MCPD_LIMIT ? '#ef4444' : '#10b981',
                    }}
                  >
                    {output3MCPD} ppb
                  </span>
                </div>
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '40px',
                    backgroundColor: '#f1f5f9',
                    borderRadius: '6px',
                  }}
                >
                  {/* Limit Çizgisi */}
                  <div
                    style={{
                      position: 'absolute',
                      left: `${(MCPD_LIMIT / maxMCPD_Scale) * 100}%`,
                      top: '-20px',
                      bottom: '-8px',
                      width: '2px',
                      backgroundColor: '#64748b',
                      zIndex: 10,
                    }}
                  ></div>
                  <div
                    style={{
                      position: 'absolute',
                      left: `${(MCPD_LIMIT / maxMCPD_Scale) * 100}%`,
                      top: '-36px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      color: '#64748b',
                      transform: 'translateX(-50%)',
                    }}
                  >
                    Limit: {MCPD_LIMIT}
                  </div>

                  {/* Dolgu (Bar) */}
                  <div
                    style={{
                      height: '100%',
                      backgroundColor:
                        output3MCPD >= MCPD_LIMIT ? '#ef4444' : '#10b981',
                      borderRadius: '6px',
                      width: `${Math.min(
                        (output3MCPD / maxMCPD_Scale) * 100,
                        100
                      )}%`,
                      transition: 'width 0.4s ease-out',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      paddingRight: '8px',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    }}
                  >
                    {output3MCPD > MCPD_LIMIT * 0.2 && `${output3MCPD}`}
                  </div>
                </div>
              </div>
            </div>

            {/* Metin Analiz Kutusu */}
            <div
              style={{
                backgroundColor: '#1e293b',
                color: '#f1f5f9',
                padding: '24px',
                borderRadius: '8px',
                boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                border: '1px solid #334155',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '4px',
                  height: '100%',
                  backgroundColor: '#3b82f6',
                }}
              ></div>
              <h2
                style={{
                  fontSize: '14px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: '#94a3b8',
                  marginBottom: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Wind size={16} /> Mekanizma Analizi & Kök Neden
              </h2>
              <div
                style={{
                  fontSize: '14px',
                  lineHeight: '1.625',
                  fontFamily: 'monospace',
                }}
              >
                {analysisText ? (
                  <p>{analysisText}</p>
                ) : (
                  <p style={{ color: '#64748b' }}>
                    Parametre analizi yapılıyor...
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
