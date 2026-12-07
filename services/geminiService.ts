
import { GoogleGenAI } from "@google/genai";

export const generateDiagnosis = async (deviceModel: string, issueDescription: string): Promise<string> => {
  if (!navigator.onLine) {
    return "عذراً، التشخيص الذكي يتطلب اتصالاً بالإنترنت.";
  }

  if (!process.env.API_KEY) {
    console.warn("API Key not found in environment variables");
    return "الخدمة غير متوفرة (API Key missing)";
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const promptText = `
      أنت مهندس صيانة محترف وخبير جداً في "مركز Mobifix للصيانة".
      أنت تمتلك خبرة واسعة وشاملة في صيانة الآيفون (iPhone)، الأندرويد (Android)، والتابلت بجميع الموديلات.
      أنت تستخدم أدوات احترافية عالمية، مبرمجات الصيانة، ولديك جميع برامج المخططات (Schematics/Dongles) وتجيد تتبع المسارات.
      تتميز بدقة تحليل الأعطال وفهم الدوائر الإلكترونية (IC Power, CPU, eMMC, Charging IC) بعمق.

      الجهاز: ${deviceModel}
      وصف العطل: ${issueDescription}
      
      المطلوب منك كخبير:
      1. تحليل فني دقيق للعطل (اذكر الاحتمالات المتعلقة بالدوائر أو الآيسيات المسببة للمشكلة).
      2. خطوات فحص احترافية وعملية (مثلاً: قياس ممانعات على كونكتر معين، فحص فولتيات VCC_MAIN/VPH_PWR، أو استخدام الباور سبلاي للتحقق من السحب).
      3. الحل المقترح بدقة (تغيير قطعة، ريبول Reballing، سوفتوير، أو جامبر).
      4. تقدير مستوى صعوبة الإصلاح.
      
      اكتب الرد بنقاط فنية مختصرة ودقيقة جداً باللهجة العربية الهندسية المفهومة للفنيين المحترفين.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
    });

    return response.text || "لم يتم استلام رد من الذكاء الاصطناعي، يرجى المحاولة لاحقاً.";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    if (error?.message?.includes('403') || error?.message?.includes('API key')) {
      return "خطأ في مفتاح الـ API، يرجى مراجعة الإعدادات.";
    }
    return "حدث خطأ أثناء محاولة التشخيص الذكي. قد يكون السبب ضغطاً على الخادم.";
  }
};
