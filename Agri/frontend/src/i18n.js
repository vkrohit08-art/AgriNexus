import React, { createContext, useContext, useMemo, useState } from 'react';

const kannada = {
  Onion: 'ಈರುಳ್ಳಿ', Tomato: 'ಟೊಮೇಟೊ', Potato: 'ಆಲೂಗಡ್ಡೆ', Rice: 'ಅಕ್ಕಿ', Maize: 'ಮೆಕ್ಕೆಜೋಳ',
  'Green Chilli': 'ಹಸಿಮೆಣಸಿನಕಾಯಿ', 'Green Gram': 'ಹೆಸರುಕಾಳು', 'Bengal Gram': 'ಕಡಲೆಕಾಳು', Groundnut: 'ಕಡಲೆಕಾಯಿ',
  Soybean: 'ಸೋಯಾಬೀನ್', Cotton: 'ಹತ್ತಿ', Jowar: 'ಜೋಳ', Ragi: 'ರಾಗಿ', Tur: 'ತೊಗರಿ', Sugarcane: 'ಕಬ್ಬು',
  Farmer: 'ರೈತರು', 'Here is your crop market update': 'ನಿಮ್ಮ ಬೆಳೆ ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಇಲ್ಲಿದೆ',
  Crop: 'ಬೆಳೆ', District: 'ಜಿಲ್ಲೆ', 'Choose crop': 'ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ', 'Choose district': 'ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ',
  'Market data ready': 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಸಿದ್ಧವಾಗಿದೆ', 'Checking market data': 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ',
  Home: 'ಮುಖಪುಟ', 'Market Prices': 'ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು', 'Compare Markets': 'ಮಾರುಕಟ್ಟೆ ಹೋಲಿಕೆ',
  'Best Place to Sell': 'ಮಾರಾಟಕ್ಕೆ ಉತ್ತಮ ಸ್ಥಳ', Buyers: 'ಖರೀದಿದಾರರು',
  'Simple Market Helper': 'ಸರಳ ಮಾರುಕಟ್ಟೆ ಸಹಾಯಕ', 'Backend API': 'ಬ್ಯಾಕೆಂಡ್ ಸಂಪರ್ಕ', '● Connected': '● ಸಂಪರ್ಕಗೊಂಡಿದೆ', '● Offline': '● ಸಂಪರ್ಕ ಇಲ್ಲ',
  'YOUR FARM, YOUR MARKET': 'ನಿಮ್ಮ ಕೃಷಿ, ನಿಮ್ಮ ಮಾರುಕಟ್ಟೆ', 'Grow well.': 'ಚೆನ್ನಾಗಿ ಬೆಳೆಸಿ.', 'Sell smarter.': 'ಬುದ್ಧಿವಂತಿಕೆಯಿಂದ ಮಾರಿ.',
  'Simple crop prices and market choices to help you decide where to sell.': 'ಎಲ್ಲಿ ಮಾರಾಟ ಮಾಡಬೇಕು ಎಂದು ನಿರ್ಧರಿಸಲು ಬೆಲೆ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಆಯ್ಕೆಗಳನ್ನು ಸುಲಭವಾಗಿ ನೋಡಿ.',
  'See my farm': 'ನನ್ನ ಕೃಷಿ ನೋಡಿ', 'Compare markets': 'ಮಾರುಕಟ್ಟೆ ಹೋಲಿಸಿ', 'Your market helper is ready': 'ನಿಮ್ಮ ಮಾರುಕಟ್ಟೆ ಸಹಾಯಕ ಸಿದ್ಧವಾಗಿದೆ',
  'Market information refreshed': 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ನವೀಕರಿಸಲಾಗಿದೆ', 'Market update': 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ', 'Choose a crop to get started': 'ಪ್ರಾರಂಭಿಸಲು ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ',
  'Sync market data': 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ನವೀಕರಿಸಿ', Updated: 'ನವೀಕರಿಸಲಾಗಿದೆ', 'Your crops': 'ನಿಮ್ಮ ಬೆಳೆಗಳು', 'Tap a crop for details': 'ವಿವರಗಳಿಗೆ ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ',
  'Farm market helper': 'ಕೃಷಿ ಮಾರುಕಟ್ಟೆ ಸಹಾಯಕ', 'market helper': 'ಮಾರುಕಟ್ಟೆ ಸಹಾಯಕ',
  'Compare today’s mandi prices and estimated transport costs before choosing where to sell.': 'ಎಲ್ಲಿ ಮಾರಾಟ ಮಾಡಬೇಕೆಂದು ಆಯ್ಕೆ ಮಾಡುವ ಮೊದಲು ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮತ್ತು ಸಾಗಣೆ ವೆಚ್ಚ ಹೋಲಿಸಿ.',
  'Tomatoes are perishable. Check nearby prices and plan a quick route to market.': 'ಟೊಮೇಟೊ ಬೇಗ ಹಾಳಾಗುತ್ತದೆ. ಹತ್ತಿರದ ಬೆಲೆ ನೋಡಿ ಮತ್ತು ಬೇಗ ಮಾರುಕಟ್ಟೆಗೆ ಸಾಗಿಸುವ ಯೋಜನೆ ಮಾಡಿ.',
  'Compare market prices for your harvest quantity to estimate your net earnings.': 'ನಿಮ್ಮ ಫಸಲಿನ ಪ್ರಮಾಣಕ್ಕೆ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಹೋಲಿಸಿ, ಅಂದಾಜು ಆದಾಯ ತಿಳಿಯಿರಿ.',
  'Check current market prices and compare nearby buyers before taking your crop to market.': 'ಬೆಳೆಯನ್ನು ಮಾರುಕಟ್ಟೆಗೆ ಕೊಂಡೊಯ್ಯುವ ಮೊದಲು ಇಂದಿನ ಬೆಲೆ ಮತ್ತು ಹತ್ತಿರದ ಖರೀದಿದಾರರನ್ನು ಹೋಲಿಸಿ.',
  'Compare district prices and transport costs to find a suitable market for your maize.': 'ಮೆಕ್ಕೆಜೋಳಕ್ಕೆ ಸೂಕ್ತ ಮಾರುಕಟ್ಟೆ ಹುಡುಕಲು ಜಿಲ್ಲೆಯ ಬೆಲೆ ಮತ್ತು ಸಾಗಣೆ ವೆಚ್ಚ ಹೋಲಿಸಿ.',
  'Choose your district and quantity to compare estimated earnings after transport.': 'ಸಾಗಣೆ ವೆಚ್ಚದ ನಂತರದ ಅಂದಾಜು ಆದಾಯ ಹೋಲಿಸಲು ಜಿಲ್ಲೆ ಮತ್ತು ಪ್ರಮಾಣ ಆಯ್ಕೆಮಾಡಿ.',
  'Explore crop prices': 'ಬೆಳೆ ಬೆಲೆ ನೋಡಿ', 'Choose your district / market': 'ನಿಮ್ಮ ಜಿಲ್ಲೆ / ಮಾರುಕಟ್ಟೆ ಆಯ್ಕೆಮಾಡಿ',
  'Forecast Horizon:': 'ಮುನ್ಸೂಚನೆ ಅವಧಿ:', 'Training chronological ML model & evaluating baseline...': 'ಬೆಲೆ ಮುನ್ಸೂಚನೆ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...',
  'Smart Sell – Store – Transport Decision Engine': 'ಮಾರಾಟ – ಸಂಗ್ರಹ – ಸಾಗಣೆ ನಿರ್ಧಾರ',
  'Evaluates Sell Now, Store & Sell Later, and Transport to Another Market side by side': 'ಈಗ ಮಾರಾಟ, ಸಂಗ್ರಹಿಸಿ ನಂತರ ಮಾರಾಟ ಮತ್ತು ಬೇರೆ ಮಾರುಕಟ್ಟೆಗೆ ಸಾಗಣೆ ಆಯ್ಕೆಗಳನ್ನು ಹೋಲಿಸುತ್ತದೆ',
  'Your district / starting market': 'ನಿಮ್ಮ ಜಿಲ್ಲೆ / ಆರಂಭಿಕ ಮಾರುಕಟ್ಟೆ', 'Quantity (qtl)': 'ಪ್ರಮಾಣ (ಕ್ವಿಂಟಾಲ್)',
  'Avail. Storage (qtl)': 'ಲಭ್ಯ ಸಂಗ್ರಹಣೆ (ಕ್ವಿಂಟಾಲ್)', 'Storage Days': 'ಸಂಗ್ರಹಣೆ ದಿನಗಳು',
  'Storage ₹/qtl/day': 'ಸಂಗ್ರಹ ವೆಚ್ಚ ₹/ಕ್ವಿಂಟಾಲ್/ದಿನ', 'Handling ₹/qtl': 'ನಿರ್ವಹಣೆ ₹/ಕ್ವಿಂಟಾಲ್',
  'Local Trans. ₹': 'ಸ್ಥಳೀಯ ಸಾಗಣೆ ₹', 'Other Exp. ₹': 'ಇತರೆ ವೆಚ್ಚ ₹', 'Recalculate Optimal Action': 'ಉತ್ತಮ ಆಯ್ಕೆಯನ್ನು ಮತ್ತೆ ಲೆಕ್ಕಿಸಿ',
  'Evaluating...': 'ಲೆಕ್ಕಿಸಲಾಗುತ್ತಿದೆ...', 'Recommended:': 'ಶಿಫಾರಸು:', 'Sell Now (Current Market)': 'ಈಗ ಮಾರಾಟ (ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ)',
  'Storage Cost': 'ಸಂಗ್ರಹ ವೆಚ್ಚ', 'Transport Cost': 'ಸಾಗಣೆ ವೆಚ್ಚ', 'Gross Revenue': 'ಒಟ್ಟು ಆದಾಯ', 'Price Used': 'ಬಳಸಿದ ಬೆಲೆ',
  'Expected Net Revenue': 'ಅಂದಾಜು ನಿವ್ವಳ ಆದಾಯ', 'Crop Price Forecasting': 'ಬೆಳೆ ಬೆಲೆ ಮುನ್ಸೂಚನೆ',
  Days: 'ದಿನಗಳು', 'Model MAE': 'ಮಾದರಿ ದೋಷ', 'Naive MAE': 'ಸರಳ ಮಾದರಿ ದೋಷ', Reliability: 'ವಿಶ್ವಾಸಾರ್ಹತೆ',
  'Uncertainty Note:': 'ಅಂದಾಜಿನ ಮಿತಿ:', 'Estimate Interval': 'ಅಂದಾಜಿನ ವ್ಯಾಪ್ತಿ', 'Historical (Observed/Sim)': 'ಹಿಂದಿನ ಬೆಲೆ', 'Modeled Future Forecast': 'ಮುಂದಿನ ಬೆಲೆ ಮುನ್ಸೂಚನೆ',
  'Module 1': 'ಭಾಗ 1', 'Sell Now': 'ಈಗ ಮಾರಾಟ', 'Store & Sell Later': 'ಸಂಗ್ರಹಿಸಿ ನಂತರ ಮಾರಾಟ',
  'Transport to Another Market': 'ಬೇರೆ ಮಾರುಕಟ್ಟೆಗೆ ಸಾಗಣೆ', 'Handling & Other': 'ನಿರ್ವಹಣೆ ಮತ್ತು ಇತರೆ',
  'Choose your district for Smart Sell': 'ಮಾರಾಟ ಆಯ್ಕೆಗೆ ಜಿಲ್ಲೆ ಆರಿಸಿ', 'Choose district for crop price forecast': 'ಬೆಲೆ ಮುನ್ಸೂಚನೆಗೆ ಜಿಲ್ಲೆ ಆರಿಸಿ',
  'Choose crop for price forecast': 'ಬೆಲೆ ಮುನ್ಸೂಚನೆಗೆ ಬೆಳೆ ಆರಿಸಿ', 'Explore Dashboard': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ನೋಡಿ', 'View Market Analytics': 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ನೋಡಿ',
};

const hindi = {
  Onion: 'प्याज़', Tomato: 'टमाटर', Potato: 'आलू', Rice: 'चावल', Maize: 'मक्का',
  'Green Chilli': 'हरी मिर्च', 'Green Gram': 'मूंग', 'Bengal Gram': 'चना', Groundnut: 'मूंगफली',
  Soybean: 'सोयाबीन', Cotton: 'कपास', Jowar: 'ज्वार', Ragi: 'रागी', Tur: 'अरहर', Sugarcane: 'गन्ना',
  Farmer: 'किसान', 'Here is your crop market update': 'आपकी फसल और बाज़ार की जानकारी यहाँ है',
  Crop: 'फसल', District: 'ज़िला', 'Choose crop': 'फसल चुनें', 'Choose district': 'ज़िला चुनें',
  'Market data ready': 'बाज़ार की जानकारी तैयार है', 'Checking market data': 'बाज़ार की जानकारी जाँची जा रही है',
  Home: 'होम', 'Market Prices': 'बाज़ार भाव', 'Compare Markets': 'बाज़ार तुलना', 'Best Place to Sell': 'बेचने की सही जगह', Buyers: 'खरीदार',
  'Simple Market Helper': 'आसान बाज़ार सहायक', 'Backend API': 'बैकएंड स्थिति', '● Connected': '● जुड़ा हुआ', '● Offline': '● ऑफ़लाइन',
  'YOUR FARM, YOUR MARKET': 'आपका खेत, आपका बाज़ार', 'Grow well.': 'अच्छी फसल उगाएँ।', 'Sell smarter.': 'समझदारी से बेचें।',
  'Simple crop prices and market choices to help you decide where to sell.': 'कहाँ बेचना है, यह तय करने के लिए फसल के भाव और बाज़ार के विकल्प आसानी से देखें।',
  'See my farm': 'मेरा खेत देखें', 'Compare markets': 'बाज़ारों की तुलना करें', 'Your market helper is ready': 'आपका बाज़ार सहायक तैयार है',
  'Market information refreshed': 'बाज़ार की जानकारी अपडेट हुई', 'Market update': 'बाज़ार अपडेट', 'Choose a crop to get started': 'शुरू करने के लिए फसल चुनें',
  'Sync market data': 'बाज़ार की जानकारी अपडेट करें', Updated: 'अपडेट हुआ', 'Your crops': 'आपकी फसलें', 'Tap a crop for details': 'जानकारी के लिए फसल चुनें',
  'Farm market helper': 'किसान बाज़ार सहायक', 'market helper': 'बाज़ार सहायक',
  'Compare today’s mandi prices and estimated transport costs before choosing where to sell.': 'बेचने की जगह चुनने से पहले आज के मंडी भाव और अनुमानित ढुलाई खर्च की तुलना करें।',
  'Tomatoes are perishable. Check nearby prices and plan a quick route to market.': 'टमाटर जल्दी खराब होते हैं। पास के भाव देखें और जल्दी मंडी पहुँचाने की योजना बनाएँ।',
  'Compare market prices for your harvest quantity to estimate your net earnings.': 'अपनी फसल की मात्रा के लिए बाज़ार भाव की तुलना करके अनुमानित कमाई जानें।',
  'Check current market prices and compare nearby buyers before taking your crop to market.': 'फसल मंडी ले जाने से पहले आज के भाव और पास के खरीदारों की तुलना करें।',
  'Compare district prices and transport costs to find a suitable market for your maize.': 'मक्का बेचने के लिए सही मंडी ढूँढ़ने हेतु ज़िले के भाव और ढुलाई खर्च की तुलना करें।',
  'Choose your district and quantity to compare estimated earnings after transport.': 'ढुलाई के बाद अनुमानित कमाई की तुलना करने के लिए ज़िला और मात्रा चुनें।',
  'Explore crop prices': 'फसल के भाव देखें', 'Choose your district / market': 'अपना ज़िला / मंडी चुनें',
  'Forecast Horizon:': 'अनुमान की अवधि:', 'Training chronological ML model & evaluating baseline...': 'भाव का अनुमान तैयार हो रहा है...',
  'Smart Sell – Store – Transport Decision Engine': 'बेचें – रखें – ढुलाई निर्णय',
  'Evaluates Sell Now, Store & Sell Later, and Transport to Another Market side by side': 'अभी बेचें, रखकर बाद में बेचें और दूसरी मंडी ले जाएँ—इन विकल्पों की तुलना करें',
  'Your district / starting market': 'आपका ज़िला / शुरुआती मंडी', 'Quantity (qtl)': 'मात्रा (क्विंटल)',
  'Avail. Storage (qtl)': 'उपलब्ध भंडारण (क्विंटल)', 'Storage Days': 'भंडारण के दिन',
  'Storage ₹/qtl/day': 'भंडारण ₹/क्विंटल/दिन', 'Handling ₹/qtl': 'हैंडलिंग ₹/क्विंटल',
  'Local Trans. ₹': 'स्थानीय ढुलाई ₹', 'Other Exp. ₹': 'अन्य खर्च ₹', 'Recalculate Optimal Action': 'सबसे अच्छा विकल्प फिर से निकालें',
  'Evaluating...': 'गणना हो रही है...', 'Recommended:': 'सुझाव:', 'Sell Now (Current Market)': 'अभी बेचें (मौजूदा मंडी)',
  'Storage Cost': 'भंडारण खर्च', 'Transport Cost': 'ढुलाई खर्च', 'Gross Revenue': 'कुल आमदनी', 'Price Used': 'इस्तेमाल किया गया भाव',
  'Expected Net Revenue': 'अनुमानित शुद्ध आमदनी', 'Crop Price Forecasting': 'फसल भाव का अनुमान',
  Days: 'दिन', 'Model MAE': 'मॉडल की औसत त्रुटि', 'Naive MAE': 'साधारण मॉडल की त्रुटि', Reliability: 'विश्वसनीयता',
  'Uncertainty Note:': 'अनुमान की सीमा:', 'Estimate Interval': 'अनुमान की सीमा', 'Historical (Observed/Sim)': 'पिछले भाव', 'Modeled Future Forecast': 'आगे के भाव का अनुमान',
  'Module 1': 'भाग 1', 'Sell Now': 'अभी बेचें', 'Store & Sell Later': 'रखकर बाद में बेचें',
  'Transport to Another Market': 'दूसरी मंडी ले जाएँ', 'Handling & Other': 'हैंडलिंग और अन्य',
  'Choose your district for Smart Sell': 'बेचने के सुझाव के लिए ज़िला चुनें', 'Choose district for crop price forecast': 'भाव के अनुमान के लिए ज़िला चुनें',
  'Choose crop for price forecast': 'भाव के अनुमान के लिए फसल चुनें', 'Explore Dashboard': 'डैशबोर्ड देखें', 'View Market Analytics': 'बाज़ार की जानकारी देखें',
};

const LanguageContext = createContext({ language: 'en', setLanguage: () => {}, t: (text) => text });

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => localStorage.getItem('agri-nexus-language') || 'en');
  const setLanguage = (value) => {
    setLanguageState(value);
    localStorage.setItem('agri-nexus-language', value);
    document.documentElement.lang = value;
  };
  const t = useMemo(() => (text) => language === 'kn' ? (kannada[text] || text) : language === 'hi' ? (hindi[text] || text) : text, [language]);
  return React.createElement(LanguageContext.Provider, { value: { language, setLanguage, t } }, children);
}

export const useTranslation = () => useContext(LanguageContext);
