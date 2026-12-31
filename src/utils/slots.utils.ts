import { getLotNameDisplayName } from '@domains/links/lib/lotNameLink';
import { parseCSV } from '@domains/auction/archive/lib/parsers/csvParser';
import { isExcelFile, parseExcelFile } from '@domains/auction/archive/lib/parsers/excelParser';
import { parseJSON } from '@domains/auction/archive/lib/parsers/jsonParser';

import { Game, ID, Side, SideInfo } from '../components/Bracket/components/model';
import { ArchivedLot, Lot } from '../models/slot.model';
import { WheelItem } from '../models/wheel.model';

import { getWheelColor } from './common.utils';

type CreateSideFunc = (restItems: WheelItem[], side: Side, gameId: ID) => SideInfo;

export const getWinnerSlot = (slots: Lot[]): Lot =>
  slots.reduce((winnerSlot, slot) => (Number(winnerSlot.amount) > Number(slot.amount) ? winnerSlot : slot));

export const checkIsLotEmpty = (lot?: Lot | null): boolean => {
  if (!lot) {
    return false;
  }

  return (
    !lot.name?.trim() &&
    (lot.amount == null || lot.amount === 0) &&
    (!lot.contributors || lot.contributors.length === 0) &&
    !lot.lockedPercentage
  );
};

// export const parseWheelPreset = (text: string): WheelItem[] => {
//   return text.split('\n').map<WheelItem>((value, id) => ({ id: id.toString(), name: value, color: getWheelColor() }));
// };

export const parseSlotsPreset = (text: string): Lot[] => {
  const items = text.split('\n');

  return items.map<Lot>((item, fastId) => {
    const [name, amount = 1] = item.split(',');

    return { name, amount: Number(amount), id: Math.random().toString(), fastId, contributors: [] };
  });
};

export const parseLotsImportFile = async (file: File): Promise<ArchivedLot[]> => {
  if (isExcelFile(file)) {
    return parseExcelFile(file);
  }

  const text = await file.text();
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith('.json')) {
    const lots = parseJSON(text);
    if (!lots) throw new Error('Invalid archive file format. Expected { lots: [...] } in JSON');
    return lots;
  } else {
    return parseCSV(text);
  }
};

const slotToWheel = ({ id, name, amount, isFavorite }: Lot, excludeColors: string[] = []): WheelItem => ({
  id: id.toString(),
  name: name || '',
  displayName: getLotNameDisplayName(name),
  amount: Number(amount),
  color: getWheelColor(excludeColors),
  isFavorite: isFavorite ?? false,
});

export const SlotListToWheelList = (slots: Lot[]): WheelItem[] => {
  let previousColor: string | null = null;
  let firstColor: string | null = null;

  return slots.map((slot, index) => {
    const excludeColors = [];

    if (previousColor) {
      excludeColors.push(previousColor);
    }

    if (index === slots.length - 1 && firstColor) {
      excludeColors.push(firstColor);
    }

    const wheelItem = slotToWheel(slot, excludeColors);
    previousColor = wheelItem.color;
    if (index === 0) {
      firstColor = wheelItem.color;
    }

    return wheelItem;
  });
};

export const getTotalSize = (slots: { amount?: number | null }[]): number =>
  slots.reduce((accum, { amount }) => accum + Number(amount), 0);

export const getSlot = (slots: Lot[], slotId: string): Lot | undefined => slots.find(({ id }) => id === slotId);

export const splitSlotsWitchMostSimilarValues = (items: WheelItem[]): [WheelItem[], WheelItem[]] => {
  const restSlots = [...items];
  const a = [restSlots.splice(0, 1)[0]];
  let aSize = Number(a[0]?.amount);
  const b = [restSlots.splice(-1, 1)[0]];
  let bSize = Number(b[0]?.amount);

  while (restSlots.length > 0) {
    if (aSize + Number(restSlots[0].amount) < bSize + Number(restSlots[restSlots.length - 1].amount)) {
      aSize += Number(restSlots[0].amount);
      a.unshift(restSlots.splice(0, 1)[0]);
    } else {
      bSize += Number(restSlots[restSlots.length - 1].amount);
      b.unshift(restSlots.splice(-1, 1)[0]);
    }
  }

  return [a, b];
};

const getDuelSides = (items: WheelItem[], gameId: ID, createSide: CreateSideFunc): SideInfo[] => {
  const [a, b] = splitSlotsWitchMostSimilarValues(items);
  return [createSide(b, Side.VISITOR, gameId), createSide(a, Side.HOME, gameId)];
};

export const createGame = (
  items: WheelItem[],
  level = 0,
  matchOrder: Game[] = [],
  parentSide?: SideInfo,
  maxDepth?: number | null,
): Game | null => {
  if (!items.length) {
    return null;
  }

  const createSide = (restItems: WheelItem[], side: Side, gameId: ID): SideInfo => {
    const createdSide: SideInfo =
      restItems.length === 1
        ? {
            amount: Number(restItems[0]?.amount),
            name: restItems[0].name || '',
            id: restItems[0].id,
            side,
            gameId,
          }
        : {
            side,
            amount: getTotalSize(restItems),
            name: '',
            id: Math.random(),
            gameId,
          };

    if (restItems.length > 1) {
      createdSide.sourceGame = createGame(restItems, level + 1, matchOrder, createdSide, maxDepth);
    }

    return createdSide;
  };

  const id = Math.random();
  const shouldBeGrouped = maxDepth && level >= maxDepth;
  const sides = shouldBeGrouped
    ? items.map((item) => createSide([item], Side.VISITOR, id))
    : getDuelSides(items, id, createSide);

  const game: Game = { id, name: '', level, sides, parentSide };

  matchOrder.push(game);

  return game;
};

const getOffset = ({ sides }: Game): number => Math.ceil(sides.length / 4);

export const setOffsets = (game: Game): Game => {
  let botOffsets = { top: 0, bot: 0 };
  let topOffsets = { top: 0, bot: 0 };
  let visitorGame = game.sides[Side.VISITOR].sourceGame;
  let homeGame = game.sides[Side.HOME].sourceGame;

  if (visitorGame) {
    visitorGame = setOffsets(visitorGame);
    game.sides[Side.VISITOR].sourceGame = visitorGame;

    botOffsets = visitorGame.offset || botOffsets;
  }

  if (homeGame) {
    homeGame = setOffsets(homeGame);
    game.sides[Side.HOME].sourceGame = homeGame;

    topOffsets = homeGame.offset || topOffsets;
  }

  game.offset = {
    top: topOffsets.top + topOffsets.bot + (homeGame ? getOffset(homeGame) : 0),
    bot: botOffsets.bot + botOffsets.top + (visitorGame ? getOffset(visitorGame) : 0),
  };

  return game;
};
