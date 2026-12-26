import type { Tool } from '../../store/planStore';
import { createCalibrateTool } from './calibrateTool';
import { createMeasureTool } from './measureTool';
import { createOpeningTool } from './openingTool';
import { createRectTool } from './rectTool';
import { createSelectTool } from './selectTool';
import type { ToolHandler } from './types';
import { createWallTool } from './wallTool';

export function createTool(tool: Tool): ToolHandler {
  switch (tool) {
    case 'select':
      return createSelectTool();
    case 'wall':
      return createWallTool();
    case 'rect':
      return createRectTool('room');
    case 'block':
      return createRectTool('block');
    case 'tables':
      return createRectTool('tables');
    case 'door':
      return createOpeningTool('door');
    case 'window':
      return createOpeningTool('window');
    case 'shutter':
      return createOpeningTool('shutter');
    case 'calibrate':
      return createCalibrateTool();
    case 'measure':
      return createMeasureTool();
  }
}

export type { PointerInput, ToolHandler } from './types';
