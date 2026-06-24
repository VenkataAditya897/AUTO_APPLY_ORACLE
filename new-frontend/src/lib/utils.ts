import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function processSkillsInput(input: string, currentSkills: string[]): string[] {
  if (!input.trim()) return currentSkills;
  
  const newSkills = input.split(',')
    .map(s => s.trim())
    .filter(s => s.length > 0);
    
  const updatedSkills = [...currentSkills];
  for (const skill of newSkills) {
    if (!updatedSkills.includes(skill)) {
      updatedSkills.push(skill);
    }
  }
  
  return updatedSkills;
}
