import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const TIER_COLORS = [
  '#FFFFFF', '#F3F3F3', '#D9D9D9', '#B7B7B7', '#999999', '#666666', '#434343', '#000000',
  '#F4CCCC', '#FCE5CD', '#FFF2CC', '#D9EAD3', '#D0E0E3', '#C9DAF8', '#CFE2F3', '#D9D2E9',
  '#EA9999', '#F9CB9C', '#FFE599', '#B6D7A8', '#A2C4C9', '#A4C2F4', '#9FC5E8', '#B4A7D6',
  '#E06666', '#F6B26B', '#FFD966', '#93C47D', '#76A5AF', '#6D9EEB', '#6FA8DC', '#8E7CC3',
  '#CC0000', '#E69138', '#F1C232', '#6AA84F', '#45818E', '#3C78D8', '#3D85C6', '#674EA7',
  '#990000', '#B45F06', '#BF9000', '#38761D', '#134F5C', '#1155CC', '#0B5394', '#351C75',
  '#660000', '#783F04', '#7F6000', '#274E13', '#0C343D', '#1C4587', '#073763', '#20124D',
];

interface TierEditorDialogProps {
  open: boolean;
  isEditing: boolean;
  name: string;
  color: string;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
}

const TierEditorDialog: React.FC<TierEditorDialogProps> = ({
  open,
  isEditing,
  name,
  color,
  onClose,
  onSave,
}) => {
  const [draftName, setDraftName] = useState(name);
  const [draftColor, setDraftColor] = useState(color);

  useEffect(() => {
    if (open) {
      setDraftName(name);
      setDraftColor(color);
    }
  }, [open, name, color]);

  const colors = TIER_COLORS.some((entry) => entry.toUpperCase() === draftColor.toUpperCase())
    ? TIER_COLORS
    : [draftColor, ...TIER_COLORS];

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = draftName.trim();
    if (trimmedName) onSave(trimmedName, draftColor);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit tier' : 'Add tier'}</DialogTitle>
          <DialogDescription>Choose a title and background color for this tier.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block space-y-2 text-sm font-medium" htmlFor="tier-name">
            Tier title
            <input
              id="tier-name"
              autoFocus
              required
              maxLength={40}
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Tier color</legend>
            <div className="grid grid-cols-8 gap-2">
              {colors.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Choose ${swatch}`}
                  aria-pressed={swatch.toUpperCase() === draftColor.toUpperCase()}
                  title={swatch}
                  onClick={() => setDraftColor(swatch)}
                  className={`h-8 w-8 rounded-sm border outline-offset-1 hover:scale-110 focus:outline focus:outline-2 focus:outline-blue-600 ${swatch.toUpperCase() === draftColor.toUpperCase() ? 'border-blue-700 ring-2 ring-blue-500' : 'border-black/10'}`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">Selected: {draftColor}</div>
          </fieldset>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">{isEditing ? 'Save changes' : 'Add tier'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TierEditorDialog;
