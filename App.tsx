import React, { useState, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { AppState, ImageData } from './types';
import UploadArea from './components/UploadArea';
import ProcessingView from './components/ProcessingView';
import ResultView from './components/ResultView';
import { LogoIcon, ShieldCheckIcon } from './components/icons';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.UPLOADING);
  const [originalImage, setOriginalImage] = useState<ImageData | null>(null);
  const [processedImage, setProcessedImage] = useState<ImageData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = (e.target?.result as string).split(',')[1];
      if (base64) {
        setOriginalImage({ base64, mimeType: file.type, name: file.name });
        setAppState(AppState.PROCESSING);
        setError(null);
      } else {
        setError('لم نتمكن من قراءة الملف. الرجاء المحاولة مرة أخرى.');
        setAppState(AppState.UPLOADING);
      }
    };
    reader.onerror = () => {
      setError('حدث خطأ أثناء قراءة الملف.');
      setAppState(AppState.UPLOADING);
    };
    reader.readAsDataURL(file);
  };
  
  const processImage = useCallback(async () => {
    if (!originalImage || !process.env.API_KEY) {
      setError('الصورة الأصلية أو مفتاح API غير موجود.');
      setAppState(AppState.ERROR);
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: {
          parts: [
            {
              inlineData: {
                data: originalImage.base64,
                mimeType: originalImage.mimeType,
              },
            },
            {
              text: 'قم بإزالة خلفية هذه الصورة بالكامل. يجب أن يكون الموضوع الرئيسي واضحًا تمامًا وأن تكون الخلفية شفافة تمامًا. أخرج الصورة بصيغة PNG.',
            },
          ],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
      });

      const imagePart = response.candidates?.[0]?.content?.parts.find(part => part.inlineData);

      if (imagePart && imagePart.inlineData) {
        const newImageData = {
          base64: imagePart.inlineData.data,
          mimeType: 'image/png', // Force PNG for transparency
          name: `edited-${originalImage.name.replace(/\.[^/.]+$/, "")}.png`
        };
        setProcessedImage(newImageData);
        setAppState(AppState.RESULT);
      } else {
        throw new Error('لم يتمكن الذكاء الاصطناعي من معالجة الصورة. قد لا يدعم هذا النوع من الصور.');
      }
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'حدث خطأ غير متوقع.';
      setError(`فشلت المعالجة: ${errorMessage}`);
      setAppState(AppState.ERROR);
    }
  }, [originalImage]);

  useEffect(() => {
    if (appState === AppState.PROCESSING) {
      processImage();
    }
  }, [appState, processImage]);

  const handleReset = () => {
    setAppState(AppState.UPLOADING);
    setOriginalImage(null);
    setProcessedImage(null);
    setError(null);
  };
  
  const renderContent = () => {
    switch (appState) {
      case AppState.PROCESSING:
        return <ProcessingView />;
      case AppState.RESULT:
        return processedImage && <ResultView image={processedImage} onReset={handleReset} />;
      case AppState.ERROR:
         return (
          <div className="text-center p-8 bg-white rounded-xl shadow-lg">
            <p className="text-red-600 font-semibold mb-6 text-lg">{error}</p>
            <button
              onClick={handleReset}
              className="px-8 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-all transform hover:scale-105"
            >
              حاول مرة أخرى
            </button>
          </div>
        );
      case AppState.UPLOADING:
      default:
        return <UploadArea onImageUpload={handleImageUpload} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 sm:p-6 lg:p-8 bg-gray-50 text-gray-800">
      <header className="w-full max-w-5xl mx-auto flex items-center justify-center sm:justify-between py-4">
        <div className="flex items-center gap-3">
          <LogoIcon className="h-8 w-8 text-blue-600" />
          <h1 className="text-2xl font-bold text-gray-900">مزيل الخلفية الذكي</h1>
        </div>
        <nav className="hidden sm:flex items-center gap-6">
            <a href="#" className="text-gray-600 hover:text-blue-600 transition-colors">كيف يعمل</a>
            <a href="#" className="text-gray-600 hover:text-blue-600 transition-colors">الأسعار</a>
            <a href="#" className="font-semibold px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors">تسجيل الدخول</a>
        </nav>
      </header>

      <main className="flex-grow flex flex-col items-center justify-center w-full max-w-5xl mx-auto text-center">
        {renderContent()}
      </main>

      <footer className="w-full max-w-5xl mx-auto pt-8 mt-8 border-t border-gray-200">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 text-sm text-gray-500">
            <div className="flex items-center gap-2">
                <ShieldCheckIcon className="h-5 w-5 text-green-500"/>
                <span>آمن 100% – تُحذف الصور بعد ساعة من المعالجة.</span>
            </div>
            <p>&copy; {new Date().getFullYear()} مزيل الخلفية الذكي. جميع الحقوق محفوظة.</p>
            <div className="flex items-center gap-4">
                <a href="#" className="hover:text-blue-600">شروط الخدمة</a>
                <a href="#" className="hover:text-blue-600">سياسة الخصوصية</a>
            </div>
        </div>
        <div className="text-center mt-6 text-xs text-gray-400">
            <p>للحصول على ميزات متقدمة مثل معالجة الصور دفعة واحدة أو الدقة العالية، تحقق من خططنا المدفوعة.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
