import BaseController from "./BaseController";
import type { Route$MatchedEvent } from 'sap/ui/core/routing/Route'
import type JSONModel from 'sap/ui/model/json/JSONModel'
import type ObjectPageLayout from 'sap/uxap/ObjectPageLayout'
import UserDetailsDialog from "../view/fragments/User/UserDetailsDialog";
import { Link$PressEvent } from "sap/m/Link";
import ResourceModel from "sap/ui/model/resource/ResourceModel";
import Component from "../Component";

/**
 * @extends BaseController
 *
 * @author tts GmbH
 * @version ${version}
 *
 * @namespace ch.ktzh.bi.vsa.sjw.vikariat.controller
 * @name ch.ktzh.bi.vsa.sjw.vikariat.controller.User
 */
export default class User extends BaseController {
  /**
   * @override
   */
  public onInit() {
    super.onInit()

    const router = super.getOwnerComponent().getRouter()
    router.getRoute('user').attachPatternMatched(this._onUserRouteMatched, this)
  }

  /**
   * Event handler if the pattern for the user-details matched.
   *
   * It sets the FlexibleColumnLayout's layout accordingly and binds the
   * corresponding element to the view
   *
   * @param {Route$MatchedEvent} event - fired by the Router
   *
   * @private
   */
  private _onUserRouteMatched(event: Route$MatchedEvent) {
    const eventParams = event.getParameter('arguments');
    // @ts-expect-error id is there
    const jobReqId = eventParams.userId as string;

    const appModel = this.getModel('appData') as JSONModel;
    appModel.setProperty('/layout', 'TwoColumnsMidExpanded');
    appModel.setProperty('/enableSave', true);
    appModel.setProperty('/enableCancel', true);

    const layout = <ObjectPageLayout> this.getView().byId('ObjectPageLayout')
    layout.bindElement({
      path: `/JobRequisitionSet('${jobReqId}')`,
      model: 'jobReqs',
      parameters: {
        $expand: 'skills($expand=skill),matches($expand=candidate,machtedskills($expand=skill))'
      }
    })

    // const context = <Context> layout.getBindingContext('getData')
    // const binding = context.getBinding()
    // binding.attachEventOnce('dataReceived', () => {
    //   const userData = <JSONModel> this.getModel('userData')

    //   const data = context.getObject()
    //   userData.setProperty('/original', Object.assign({}, data))
    //   userData.setProperty(
    //     '/edit',
    //     Object.assign({
    //       subBy: [],
    //     }, data),
    //   )
    // })
  }

  /**
   * Event handler for the button to close the user detail's view.
   * Resets the FlexibleColumnLayout's layout back to 'OneColumn' and restores
   * the URL's initial state.
   *
   * @private
   */
  _onPressClose() {
    const appModel = <JSONModel> this.getModel('appData')
    appModel.setProperty('/layout', 'OneColumn')
    appModel.setProperty('/enableSave', false)
    appModel.setProperty('/enableCancel', false)

    const router = this.getRouter()
    router.navTo('main')
  }

  /**
   * This is the event handler when a candidate's link was pressed to display
   * information about the candidate e.g. the CV
   */
  public onCandidatePress(event: Link$PressEvent) {
    const link = event.getSource();
    const candidateId = link.data("id") as string;
    const component = this.getOwnerComponent() as Component;

    void UserDetailsDialog.getInstance().open(component, candidateId);
  }
}
