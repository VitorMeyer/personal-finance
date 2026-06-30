"use client";

import { createElement, useState, type ComponentType } from "react";
import {
  Award,
  Banknote,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Camera,
  Car,
  Coins,
  CreditCard,
  DollarSign,
  Dumbbell,
  Film,
  Gamepad2,
  Gift,
  Globe,
  GraduationCap,
  Hammer,
  Heart,
  Home,
  Landmark,
  Lightbulb,
  Monitor,
  Moon,
  Music,
  Palette,
  PawPrint,
  Percent,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Scissors,
  Shield,
  Shirt,
  ShoppingCart,
  Smile,
  Smartphone,
  Star,
  Stethoscope,
  Sun,
  Target,
  TrendingDown,
  TrendingUp,
  Tv,
  UtensilsCrossed,
  Wifi,
  Wrench,
  Zap,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type IconEntry = {
  name: string;
  Icon: ComponentType<{ className?: string }>;
};

const categoryIcons: IconEntry[] = [
  { name: "Banknote", Icon: Banknote },
  { name: "Home", Icon: Home },
  { name: "ShoppingCart", Icon: ShoppingCart },
  { name: "UtensilsCrossed", Icon: UtensilsCrossed },
  { name: "Car", Icon: Car },
  { name: "Bus", Icon: Bus },
  { name: "Plane", Icon: Plane },
  { name: "Heart", Icon: Heart },
  { name: "Gift", Icon: Gift },
  { name: "GraduationCap", Icon: GraduationCap },
  { name: "BookOpen", Icon: BookOpen },
  { name: "Gamepad2", Icon: Gamepad2 },
  { name: "Monitor", Icon: Monitor },
  { name: "Smartphone", Icon: Smartphone },
  { name: "Shirt", Icon: Shirt },
  { name: "Scissors", Icon: Scissors },
  { name: "Pill", Icon: Pill },
  { name: "Stethoscope", Icon: Stethoscope },
  { name: "Dumbbell", Icon: Dumbbell },
  { name: "PawPrint", Icon: PawPrint },
  { name: "Wrench", Icon: Wrench },
  { name: "Hammer", Icon: Hammer },
  { name: "Lightbulb", Icon: Lightbulb },
  { name: "Zap", Icon: Zap },
  { name: "Wifi", Icon: Wifi },
  { name: "Music", Icon: Music },
  { name: "Camera", Icon: Camera },
  { name: "Palette", Icon: Palette },
  { name: "Film", Icon: Film },
  { name: "Tv", Icon: Tv },
  { name: "Briefcase", Icon: Briefcase },
  { name: "Building2", Icon: Building2 },
  { name: "Landmark", Icon: Landmark },
  { name: "Receipt", Icon: Receipt },
  { name: "CreditCard", Icon: CreditCard },
  { name: "Coins", Icon: Coins },
  { name: "PiggyBank", Icon: PiggyBank },
  { name: "TrendingUp", Icon: TrendingUp },
  { name: "TrendingDown", Icon: TrendingDown },
  { name: "DollarSign", Icon: DollarSign },
  { name: "Percent", Icon: Percent },
  { name: "Target", Icon: Target },
  { name: "Star", Icon: Star },
  { name: "Award", Icon: Award },
  { name: "Shield", Icon: Shield },
  { name: "Globe", Icon: Globe },
  { name: "Sun", Icon: Sun },
  { name: "Moon", Icon: Moon },
];

const iconMap = new Map(categoryIcons.map((entry) => [entry.name, entry.Icon]));
const defaultIcon = Smile;

type IconPickerProps = {
  value?: string;
  onChange?: (iconName: string) => void;
};

export function IconPicker({ value, onChange }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const SelectedIcon = value ? (iconMap.get(value) ?? defaultIcon) : defaultIcon;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-9 w-full items-center justify-center rounded-md border border-input bg-input/20 transition-colors hover:bg-input/30 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        >
          {createElement(SelectedIcon, { className: "size-4 text-foreground" })}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <div className="flex items-center gap-2 border-b px-3 py-2.5">
          <Smile className="size-4 text-muted-foreground" />
          <span className="text-sm font-medium">Ícones</span>
        </div>
        <div className="grid grid-cols-7 gap-1 p-2">
          {categoryIcons.map(({ name, Icon }) => (
            <button
              key={name}
              type="button"
              className={`flex size-8 items-center justify-center rounded-md transition-colors hover:bg-muted ${
                value === name ? "bg-muted ring-1 ring-border" : ""
              }`}
              onClick={() => {
                onChange?.(name);
                setOpen(false);
              }}
              title={name}
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
