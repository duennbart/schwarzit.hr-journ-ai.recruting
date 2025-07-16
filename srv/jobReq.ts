import { Service } from "@sap/cds";

export default async (srv: Service): Promise<void> => {

  /**
   * This is the action implementation to trigger the AI APIs to update the
   * relation between jobRequisitions and candidates
   */
  srv.on("updateCandidates", async (): Promise<boolean> => {
    return true;
  });

}
