
import React, { useEffect, useRef } from 'react';
import katex from 'katex';

interface LatexRendererProps {
  content: string;
}

const LatexRenderer: React.FC<LatexRendererProps> = ({ content }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      try {
        let processedHtml = content;

        // 1. Process Block LaTeX ($$ ... $$)
        processedHtml = processedHtml.replace(/\$\$([\s\S]+?)\$\$/g, (match, tex) => {
          try {
            return `<div class="latex-block my-10 flex justify-center bg-indigo-50/40 p-8 rounded-3xl border border-indigo-100 shadow-sm animate-in zoom-in duration-500">${katex.renderToString(tex, { 
              displayMode: true, 
              throwOnError: false
            })}</div>`;
          } catch (e) {
            return match;
          }
        });

        // 2. Process Inline LaTeX ($ ... $)
        processedHtml = processedHtml.replace(/\$([\s\S]+?)\$/g, (match, tex) => {
          try {
            return `<span class="inline-latex px-1.5 py-0.5 font-semibold text-indigo-700 bg-indigo-50/50 rounded-md whitespace-nowrap">${katex.renderToString(tex, { 
              displayMode: false, 
              throwOnError: false
            })}</span>`;
          } catch (e) {
            return match;
          }
        });

        // 3. Handle Headers (### Part X)
        processedHtml = processedHtml.replace(/^### (.*$)/gim, '<h3 class="text-xl font-black text-indigo-600 mt-14 mb-6 pb-3 border-b-2 border-slate-100 uppercase tracking-[0.1em] flex items-center gap-3"><span class="w-2 h-6 bg-indigo-600 rounded-full"></span>$1</h3>');

        // 4. Handle Bold Text
        processedHtml = processedHtml.replace(/\*\*(.*?)\*\*/g, '<strong class="text-slate-900 font-bold">$1</strong>');

        // 5. Pre-process text to ensure inline numbered lists like "1. Q1 2. Q2" are broken into separate lines
        processedHtml = processedHtml.replace(/(^|\s)(\d+\.)\s/g, '\n\n$2 ');

        // 6. Split into Paragraphs (Double Newlines)
        const paragraphs = processedHtml.split(/\n\n+/);
        
        containerRef.current.innerHTML = paragraphs
          .map(p => {
            const trimmed = p.trim();
            if (!trimmed) return '';
            
            if (trimmed.startsWith('<h3')) return trimmed;

            // Detect if this paragraph is a numbered list item
            const numberedMatch = trimmed.match(/^(\d+\.)\s+(.*)/s);
            if (numberedMatch) {
              return `
                <div class="flex gap-4 mb-8 group/q animate-in slide-in-from-left-2 duration-300">
                  <span class="flex-shrink-0 w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center font-black text-sm shadow-lg group-hover/q:bg-indigo-600 transition-colors">
                    ${numberedMatch[1].replace('.', '')}
                  </span>
                  <div class="flex-1 pt-1 text-slate-700 leading-relaxed text-lg font-medium">
                    ${numberedMatch[2].replace(/\n/g, '<br />')}
                  </div>
                </div>
              `;
            }

            // Detect if this paragraph is a bullet point
            const isBullet = trimmed.startsWith('* ') || trimmed.startsWith('- ');
            if (isBullet) {
              return `
                <div class="pl-6 relative mb-4 text-slate-700 leading-relaxed text-lg flex items-start gap-3 group/bullet">
                  <span class="text-indigo-500 font-black text-xl leading-none mt-1 group-hover/bullet:scale-125 transition-transform">•</span>
                  <div class="flex-1">${trimmed.replace(/^[*-\d.]+\s*/, '').replace(/\n/g, '<br />')}</div>
                </div>
              `;
            }

            // Standard Paragraph
            return `
              <p class="mb-8 leading-relaxed text-slate-700 text-lg last:mb-0 font-medium tracking-tight">
                ${trimmed.replace(/\n/g, '<br />')}
              </p>
            `;
          })
          .join('');

      } catch (err) {
        console.error("LaTeX Rendering Error:", err);
        containerRef.current.innerText = content;
      }
    }
  }, [content]);

  return (
    <div 
      ref={containerRef} 
      className="prose prose-slate max-w-none selection:bg-indigo-100 font-inter" 
    />
  );
};

export default LatexRenderer;
