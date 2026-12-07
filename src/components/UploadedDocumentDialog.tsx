import { useEffect, useMemo } from 'react';
import { Download, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { dataUrlToBlobUrl } from '@/lib/mediaStorage';

interface UploadedDocumentDialogProps {
  documentDataUrl: string;
  documentName?: string;
  triggerLabel?: string;
  certificateNumber?: string;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
}

export function UploadedDocumentDialog({
  documentDataUrl,
  documentName,
  triggerLabel = 'View Uploaded PDF',
  certificateNumber = 'certificate',
  variant = 'outline',
  size = 'sm'
}: UploadedDocumentDialogProps) {
  const isImage = documentDataUrl.startsWith('data:image/');

  const blobUrl = useMemo(() => {
    if (!documentDataUrl || isImage) return documentDataUrl;
    return dataUrlToBlobUrl(documentDataUrl);
  }, [documentDataUrl, isImage]);

  useEffect(() => {
    return () => {
      if (blobUrl && blobUrl.startsWith('blob:')) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [blobUrl]);

  const downloadFileName =
    documentName || `${certificateNumber}_uploaded.${isImage ? 'png' : 'pdf'}`;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className="gap-2">
          <FileText className="h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex flex-row items-center justify-between pr-8">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Uploaded Official Certificate Document
          </DialogTitle>
          <a
            href={blobUrl}
            download={downloadFileName}
            className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
          >
            <Download className="h-3.5 w-3.5" />
            Download Original
          </a>
        </DialogHeader>
        <div className="mt-2 flex-1 overflow-auto rounded-lg border bg-muted/20 p-2">
          {isImage ? (
            <img
              src={documentDataUrl}
              alt="Uploaded Certificate Document"
              className="mx-auto max-h-[72vh] rounded object-contain"
            />
          ) : (
            <iframe
              src={blobUrl}
              title="Uploaded Certificate PDF"
              className="h-[72vh] w-full rounded bg-white"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
