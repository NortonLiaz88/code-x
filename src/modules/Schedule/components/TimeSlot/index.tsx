import React from 'react';
import {
  Slot,
  SlotContentWrapper,
  SlotSubtile,
  SlotTitle,
  SlotWrapper,
} from './styles';
import MorningIcon from '../../../../assets/vectors/schedule/morning.svg';
import AfternonIcon from '../../../../assets/vectors/schedule/afternon.svg';
import NightIcon from '../../../../assets/vectors/schedule/night.svg';
import {TimeSlot} from '../../../../enums';

interface TimeSlotProps {
  activeSlot?: TimeSlot;
}

export const TimeSlotComponent: React.FC<TimeSlotProps> = ({activeSlot}) => {
  return (
    <SlotWrapper>
      <SlotTitle>Momento para estudo</SlotTitle>

      <Slot active={activeSlot === TimeSlot.MORNING}>
        <MorningIcon />

        <SlotContentWrapper>
          <SlotTitle>Manhã</SlotTitle>
          <SlotSubtile>Voce reservou sua manhã para aprendizagem!</SlotSubtile>
        </SlotContentWrapper>
      </Slot>

      <Slot active={activeSlot === TimeSlot.AFTERNOON}>
        <AfternonIcon />
        <SlotContentWrapper>
          <SlotTitle>Tarde</SlotTitle>
          <SlotSubtile>Voce reservou sua tarde para aprendizagem!</SlotSubtile>
        </SlotContentWrapper>
      </Slot>

      <Slot active={activeSlot === TimeSlot.EVENING}>
        <NightIcon />
        <SlotContentWrapper>
          <SlotTitle>Noite</SlotTitle>
          <SlotSubtile>Voce reservou sua noite para aprendizagem!</SlotSubtile>
        </SlotContentWrapper>
      </Slot>
    </SlotWrapper>
  );
};
