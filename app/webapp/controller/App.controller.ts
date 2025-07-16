import BaseController from "./BaseController";
import Component from "../Component";

/**
 * @namespace schwarzit.hr.journ.ai.recruiting.controller
 */
export default class App extends BaseController {
  public onInit(): void {
    super.onInit();

    // apply content density mode to root view
    const component = this.getOwnerComponent() as Component;
    this.getView().addStyleClass(component.getContentDensityClass());
  }
}
