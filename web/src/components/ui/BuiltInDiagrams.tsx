import React from "react";
import { useLanguage } from "../../i18n/LanguageContext";

export const BuiltInDiagram: React.FC<{
  type: "mistral-moe" | "meta-llama";
}> = ({ type }) => {
  const { t } = useLanguage();

  if (type === "mistral-moe") {
    return (
      <figure className="my-6 rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] p-6">
        <figcaption className="mb-4 text-xs font-medium tracking-wide text-[#6B6860]">
          {t.course.diagramMistralCaption}
        </figcaption>
        <svg
          viewBox="0 0 760 230"
          className="h-auto w-full"
          role="img"
          aria-label="Mistral Sparse Mixture-of-Experts Router Architecture"
        >
          <rect
            x="16"
            y="82"
            width="124"
            height="64"
            rx="8"
            fill="#FFFFFF"
            stroke="#E5E3DC"
          />
          <text
            x="78"
            y="110"
            textAnchor="middle"
            fontSize="13"
            fontWeight="600"
            fill="#1F1E1C"
          >
            Input Token
          </text>
          <text
            x="78"
            y="130"
            textAnchor="middle"
            fontSize="11"
            fill="#6B6860"
          >
            Hidden State x
          </text>

          <line
            x1="140"
            y1="114"
            x2="190"
            y2="114"
            stroke="#6B6860"
            strokeWidth="1.5"
          />
          <polygon points="190,114 182,110 182,118" fill="#6B6860" />

          <rect
            x="192"
            y="68"
            width="156"
            height="92"
            rx="8"
            fill="#FFFFFF"
            stroke="#C96442"
            strokeWidth="1.5"
          />
          <text
            x="270"
            y="104"
            textAnchor="middle"
            fontSize="13"
            fontWeight="600"
            fill="#1F1E1C"
          >
            Sparse MoE Router
          </text>
          <text
            x="270"
            y="126"
            textAnchor="middle"
            fontSize="11"
            fill="#C96442"
          >
            Activates Top-2 Experts
          </text>

          <line x1="348" y1="88" x2="418" y2="38" stroke="#C96442" strokeWidth="1.5" />
          <line x1="348" y1="104" x2="418" y2="90" stroke="#D5D2CA" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="348" y1="124" x2="418" y2="142" stroke="#C96442" strokeWidth="1.5" />
          <line x1="348" y1="142" x2="418" y2="194" stroke="#D5D2CA" strokeWidth="1.2" strokeDasharray="4 3" />

          <rect x="420" y="16" width="150" height="42" rx="6" fill="#FFFFFF" stroke="#C96442" />
          <text x="495" y="41" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1F1E1C">
            Expert 1 (Active · 0.62)
          </text>

          <rect x="420" y="68" width="150" height="42" rx="6" fill="#F4F3EF" stroke="#E5E3DC" />
          <text x="495" y="93" textAnchor="middle" fontSize="12" fill="#6B6860">
            Expert 2 (Idle)
          </text>

          <rect x="420" y="120" width="150" height="42" rx="6" fill="#FFFFFF" stroke="#C96442" />
          <text x="495" y="145" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1F1E1C">
            Expert 3 (Active · 0.38)
          </text>

          <rect x="420" y="172" width="150" height="42" rx="6" fill="#F4F3EF" stroke="#E5E3DC" />
          <text x="495" y="197" textAnchor="middle" fontSize="12" fill="#6B6860">
            Experts 4–8 (Idle)
          </text>

          <line x1="570" y1="37" x2="624" y2="114" stroke="#C96442" strokeWidth="1.5" />
          <line x1="570" y1="141" x2="624" y2="114" stroke="#C96442" strokeWidth="1.5" />

          <rect
            x="626"
            y="82"
            width="118"
            height="64"
            rx="8"
            fill="#FFFFFF"
            stroke="#2E5B46"
            strokeWidth="1.5"
          />
          <text
            x="685"
            y="110"
            textAnchor="middle"
            fontSize="13"
            fontWeight="600"
            fill="#1F1E1C"
          >
            Weighted Output
          </text>
          <text
            x="685"
            y="130"
            textAnchor="middle"
            fontSize="10.5"
            fill="#2E5B46"
          >
            High Capacity · Fast
          </text>
        </svg>
      </figure>
    );
  }

  return (
    <figure className="my-6 rounded-lg border border-[#E5E3DC] bg-[#FAF9F6] p-6">
      <figcaption className="mb-4 text-xs font-medium tracking-wide text-[#6B6860]">
        {t.course.diagramMetaCaption}
      </figcaption>
      <svg
        viewBox="0 0 760 220"
        className="h-auto w-full"
        role="img"
        aria-label="Meta Llama Open-Weight Ecosystem and Guardrails Architecture"
      >
        <rect x="20" y="28" width="190" height="164" rx="8" fill="#FFFFFF" stroke="#E5E3DC" />
        <text x="115" y="58" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1F1E1C">
          Llama Model Family
        </text>
        <rect x="38" y="76" width="154" height="28" rx="5" fill="#F4F3EF" stroke="#E5E3DC" />
        <text x="115" y="94" textAnchor="middle" fontSize="11.5" fill="#1F1E1C">
          1B / 3B · Edge &amp; Mobile
        </text>
        <rect x="38" y="112" width="154" height="28" rx="5" fill="#F4F3EF" stroke="#E5E3DC" />
        <text x="115" y="130" textAnchor="middle" fontSize="11.5" fill="#1F1E1C">
          8B / 70B · Private Serving
        </text>
        <rect x="38" y="148" width="154" height="28" rx="5" fill="#FFFFFF" stroke="#C96442" />
        <text x="115" y="166" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#C96442">
          405B · Synthetic &amp; Teacher
        </text>

        <line x1="210" y1="110" x2="262" y2="110" stroke="#6B6860" strokeWidth="1.5" />
        <polygon points="262,110 254,106 254,114" fill="#6B6860" />

        <rect x="264" y="64" width="144" height="92" rx="8" fill="#FFFFFF" stroke="#E5E3DC" />
        <text x="336" y="100" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1F1E1C">
          Llama Guard
        </text>
        <text x="336" y="122" textAnchor="middle" fontSize="11" fill="#6B6860">
          Input &amp; Output Safety
        </text>
        <text x="336" y="138" textAnchor="middle" fontSize="11" fill="#6B6860">
          Prompt Risk Classifier
        </text>

        <line x1="408" y1="110" x2="458" y2="110" stroke="#6B6860" strokeWidth="1.5" />
        <polygon points="458,110 450,106 450,114" fill="#6B6860" />

        <rect x="460" y="64" width="144" height="92" rx="8" fill="#FFFFFF" stroke="#2E5B46" strokeWidth="1.5" />
        <text x="532" y="100" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1F1E1C">
          Private Inference
        </text>
        <text x="532" y="122" textAnchor="middle" fontSize="11" fill="#6B6860">
          vLLM / Ollama / Azure
        </text>
        <text x="532" y="138" textAnchor="middle" fontSize="11" fill="#2E5B46">
          128K Context · RAG
        </text>

        <line x1="604" y1="110" x2="646" y2="110" stroke="#6B6860" strokeWidth="1.5" />
        <polygon points="646,110 638,106 638,114" fill="#6B6860" />

        <rect x="648" y="76" width="92" height="68" rx="8" fill="#FFFFFF" stroke="#E5E3DC" />
        <text x="694" y="106" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1F1E1C">
          Safe Output
        </text>
        <text x="694" y="125" textAnchor="middle" fontSize="11" fill="#6B6860">
          Grounded
        </text>
      </svg>
    </figure>
  );
};
