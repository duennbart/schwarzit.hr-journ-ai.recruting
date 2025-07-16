import Dialog from "sap/m/Dialog";
import Fragment from "sap/ui/core/Fragment";
import ResourceModel from "sap/ui/model/resource/ResourceModel";
import Component from "../../../Component";

export default class UserDetailsDialog extends Dialog {
  private static _instance: UserDetailsDialog;
  private _dialog: Dialog;

  /**
   * This enables the Singleton pattern
   */
  private constructor() {
    super()
  }
  public static getInstance(): UserDetailsDialog {
    return this._instance || (this._instance = new this())
  }

  /**
   * @override
   */
  //@ts-expect-error we're overriding the dialog's open
  public async open(component: Component, userId: string): Promise<void> {
    if (!this._dialog) {
      this._dialog = await Fragment.load({
        name: "schwarzit.hr.journ.ai.recruiting.view.fragments.User.UserDetailsDialog",
        type: "XML",
        controller: this,
      }) as Dialog

      const rm = component.getModel("i18n");
      this._dialog.setModel(rm, "i18n");

      const model = component.getModel("jobReqs");
      this._dialog.setModel(model, "jobReqs");
    }

    this._dialog.bindElement({
      path: `/CandidateSet('${userId}')`,
      model: "jobReqs",
    });

    this._dialog.open();
  }

  _formatTitle(title: string, userName: string): string {
    debugger;
    return `${title} (${userName})`;
  }

  /**
   * This is the close button's event handler to close the dialog
   */
  public onClose() {
    this._dialog.close();
  }
}
