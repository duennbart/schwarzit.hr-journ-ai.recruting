import BaseController from "./BaseController";
import type { Link$PressEvent } from 'sap/m/Link';
import ODataModel from "sap/ui/model/odata/v4/ODataModel";
import MessageBox from "sap/m/MessageBox";
import MessageToast from "sap/m/MessageToast";
import ResourceModel from "sap/ui/model/resource/ResourceModel";

/**
 * @namespace schwarzit.hr.journ.ai.recruiting.controller
 */
export default class Main extends BaseController {
  onInit() {
    super.onInit()

    void this._applyBinding({
      path: '/JobRequisitionSet',
      templatePath: 'schwarzit.hr.journ.ai.recruiting.view.fragments.Main.ColumnListItem',
    });
  }

  /**
   * This is the event handler, to process the navigation to the detail page
   *
   * @param {Link$PressEvent} event - fired by the Link
   * @public
   */
  public onLinkPress(event: Link$PressEvent) {
    const link = event.getSource();
    const jobReqId = link.data('id') as string;

    const router = this.getRouter();
    router.navTo('user', {
      userId: jobReqId,
    });
  }

  /**
   * This is the table button's event handler to trigger an action in the
   * backend that triggers to update the relation between jobRequisitions and
   * candidates
   *
   * @public
   */
  public async onUpdateCandidatesPress() {
    const model = this.getModel("jobReqs") as ODataModel;
    const context = model.bindContext('/updateCandidates(...)');

    const i18nModel = this.getModel("i18n") as ResourceModel;
    const rb = await i18nModel.getResourceBundle();

    context.invoke().then(() => {
      model.refresh();

      const text = rb.getText("main.table.button.refresh.success");
      MessageToast.show(text);
    }).catch((error) => {
      if (error instanceof Error) {
        MessageBox.error(error.message)
      } else {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        MessageBox.error(error)
      }
    });
  }
}
