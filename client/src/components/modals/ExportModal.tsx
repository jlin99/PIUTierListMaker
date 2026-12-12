import React, { useLayoutEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toPng } from 'html-to-image';
import { useToast } from '@/hooks/use-toast';
import { TierList } from '@/data/data-types';
import TierRow from '@/components/TierRow';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  tierList: TierList;
}

const PREVIEW_WIDTH = 960;

const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, tierList }) => {
  const previewRef = useRef<HTMLDivElement>(null);
  const previewViewportRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewScale, setPreviewScale] = useState(1);

  useLayoutEffect(() => {
    if (!isOpen) return;

    const resizePreview = () => {
      const preview = previewRef.current;
      const viewport = previewViewportRef.current;
      if (!preview || !viewport) return;

      const availableWidth = Math.max(1, viewport.clientWidth - 32);
      const availableHeight = Math.max(1, viewport.clientHeight - 48);
      const contentWidth = Math.max(PREVIEW_WIDTH, preview.scrollWidth);
      const contentHeight = Math.max(1, preview.offsetHeight, preview.scrollHeight);
      const heightScale = availableHeight / contentHeight;
      const widthScale = availableWidth / contentWidth;
      setPreviewScale(Math.min(1, heightScale, widthScale));
    };

    resizePreview();
    const observer = new ResizeObserver(resizePreview);
    if (previewViewportRef.current) observer.observe(previewViewportRef.current);
    if (previewRef.current) observer.observe(previewRef.current);
    window.addEventListener('resize', resizePreview);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resizePreview);
    };
  }, [isOpen, tierList]);

  const waitForImages = async (element: HTMLElement): Promise<void> => {
    const images = element.getElementsByTagName('img');
    const imagePromises = Array.from(images).map(img => {
      if (img.complete) return Promise.resolve();
      return new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve; // Resolve even on error to not block the process
      });
    });
    await Promise.all(imagePromises);
  };

  const generateImage = async () => {
    if (!previewRef.current) {
      toast({
        title: "Error",
        description: "Could not generate image. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsGenerating(true);
      
      // Wait for all images to load
      await waitForImages(previewRef.current);

      const imageData = await toPng(previewRef.current, {
        cacheBust: true, 
        pixelRatio: 1,
        skipFonts: true,
        skipAutoScale: true,
        width: Math.max(PREVIEW_WIDTH, previewRef.current.scrollWidth),
        height: previewRef.current.scrollHeight,
        style: { transform: 'none', transformOrigin: 'top left' },
      });

      const link = document.createElement('a');
      link.download = `${tierList.name}.png`;
      link.href = imageData;
      link.click();

      toast({
        title: "Success",
        description: "Tier list image has been downloaded.",
      });

      onClose();
    } catch (error) {
      console.error('Error generating image:', error);
      toast({
        title: "Error",
        description: "Failed to generate image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="grid-rows-[auto_minmax(0,1fr)_auto] max-h-[90vh] w-[calc(100vw-2rem)] max-w-5xl overflow-hidden">
        <DialogHeader>
          <DialogTitle className="font-poppins font-bold text-lg">Export Tier List</DialogTitle>
        </DialogHeader>
        
        <div className="min-h-0">
          <div className="mb-3 font-medium">Preview</div>
          <div ref={previewViewportRef} role="region" aria-label="Tier list preview" className="relative h-[calc(90vh-13rem)] min-h-[120px] max-h-[620px] overflow-hidden rounded-lg border bg-gray-100">
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden p-4">
              <div className="shrink-0" style={{ transform: `scale(${previewScale})`, transformOrigin: 'center center' }}>
                <div className="rounded border bg-white p-4" ref={previewRef} style={{ width: PREVIEW_WIDTH }}>
                  <div className="space-y-4">
                    <h2 className="font-poppins font-bold text-xl mb-4">
                      {tierList.name}
                    </h2>
                    {tierList.tiers.map((tier) => (
                      <TierRow
                        key={tier.tierId}
                        tier={tier}
                        charts={tier.charts}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <DialogFooter className="bg-gray-50 p-4 sm:px-6">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={generateImage} 
            className="bg-[#4C1D95] hover:bg-[#3B0764]"
            disabled={isGenerating}
          >
            {isGenerating ? 'Generating...' : 'Download Image'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ExportModal;
