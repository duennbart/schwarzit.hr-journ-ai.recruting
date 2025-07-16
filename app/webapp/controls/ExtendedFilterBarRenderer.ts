/*!
 * ${copyright}
 */
import type RenderManager from 'sap/ui/core/RenderManager'
import type ExtendedFilterBar from './ExtendedFilterBar'

/**
 * Status renderer.
 *
 * @namespace schwarzit.hr.journ.ai.recruiting.controller.controls
 * @name schwarzit.hr.journ.ai.recruiting.controller.controls.ExtendesFilterBarRenderer
 */
const ExtendedFilterBarRenderer = {
  apiVersion: 2, // usage of DOM Patcher

  /**
   * Renders the HTML for the given control, using the provided {@link RenderManager}.
   *
   * @param {RenderManager} rm - The reference to the <code>sap.ui.core.RenderManager</code>
   * @param {Example} control - The control instance to be rendered
   */
  render(rm: RenderManager, control: ExtendedFilterBar) {
    // @ts-ignore 'getAggregation' exists with UI5
    const extendedFilterBar = control.getAggregation('_filterGroupItems')
    // @ts-ignore 'extendedFilterBar' inherits from ManagedObject
    rm.renderControl(extendedFilterBar)
  },
}

export default ExtendedFilterBarRenderer
