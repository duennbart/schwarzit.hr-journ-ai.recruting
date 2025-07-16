import type ResourceBundle from 'sap/base/i18n/ResourceBundle'
import type ColumnListItem from 'sap/m/ColumnListItem'
import { ListType } from 'sap/m/library'
import Link from 'sap/m/Link'
import type { ListBase$ItemPressEvent, ListBase$SelectionChangeEvent } from 'sap/m/ListBase'
import type Popover from 'sap/m/Popover'
import type Table from 'sap/m/Table'
import { type AggregationBindingInfo } from 'sap/ui/base/ManagedObject'
import Fragment from 'sap/ui/core/Fragment'
import Controller from 'sap/ui/core/mvc/Controller'
import type Router from 'sap/ui/core/routing/Router'
import UIComponent from 'sap/ui/core/UIComponent'
import type Filter from 'sap/ui/model/Filter'
import FilterType from 'sap/ui/model/FilterType'
import type JSONModel from 'sap/ui/model/json/JSONModel'
import type ListBinding from 'sap/ui/model/ListBinding'
import type Model from 'sap/ui/model/Model'
import type { ODataListBinding$ChangeEvent } from 'sap/ui/model/odata/v4/ODataListBinding'
import type ExtendedFilterBar from '../controls/ExtendedFilterBar'
import Component from '../Component'
import ResourceModel from 'sap/ui/model/resource/ResourceModel'
import { FilterBar$SearchEvent } from 'sap/ui/comp/filterbar/FilterBar'

type BindingParameters = AggregationBindingInfo & {
  templatePath: string
}

/**
 * @extends Controller
 *
 * @author mmmake GmbH
 * @version ${version}
 *
 * @namespace schwarzit.hr.journ.ai.recruiting.controller
 * @name schwarzit.hr.journ.ai.recruiting.controller.BaseController
 */
export default abstract class BaseController extends Controller {
  /**
   * This array of filters is used in '_applyBinding'.
   * This ensures, that given filters (triggered by an nagivation and a
   * 'routeMatched') are stored.
   * When additional filters are provided by the FilterBar, we have to ensure
   * that the preset filters are applied as well!
   */
  protected _presetFilter: Filter;
  protected _avatarPopover: Popover;
  protected static table: Table;

  /**
   * @override
   */
  onInit(): void {
    const component = this.getOwnerComponent() as Component;
    const css = component.getContentDensityClass();

    if (this.byId("jobReqsTable")) {
      BaseController.table = this.byId("jobReqsTable") as Table;
    }

    // set the correct CSS class, so the UI is sized according to the used
    // device
    const view = super.getView()
    view.addStyleClass(css)
  }

  /**
   * Convenience method for accessing the component of the controller's view.
   * @returns The component of the controller's view
   */
  public getOwnerComponent(): UIComponent {
    return <UIComponent>super.getOwnerComponent()
  }

  /**
   * Convenience method to get the components' router instance.
   * @returns The router instance
   */
  public getRouter(): Router {
    return UIComponent.getRouterFor(this)
  }

  /**
   * Convenience method for getting the i18n resource bundle of the component.
   * @returns The i18n resource bundle of the component
   */
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
  public getResourceBundle(): ResourceBundle | Promise<ResourceBundle> {
    const model = this.getOwnerComponent().getModel('i18n') as ResourceModel;
    return model.getResourceBundle() as ResourceBundle;
  }

  /**
   * Convenience method for getting the view model by name in every controller of the application.
   * @param [name] The model name
   * @returns The model instance
   */
  public getModel(name?: string): Model | undefined {
    return this.getView().getModel(name)
  }

  /**
   * Convenience method for setting the view model in every controller of the application.
   * @param model The model instance
   * @param [name] The model name
   * @returns The current base controller instance
   */
  public setModel(model: Model, name?: string): BaseController {
    this.getView().setModel(model, name)
    // TODO: why return 'this' but 'setModel' returns the view??
    return this
  }

  /**
   * Convenience method for triggering the navigation to a specific target.
   * @public
   * @param name Target name
   * @param [parameters] Navigation parameters
   * @param [replace] Defines if the hash should be replaced (no browser history entry) or set (browser history entry)
   */
  public navTo(name: string, parameters?: object, replace?: boolean): void {
    this.getRouter().navTo(name, parameters, undefined, replace)
  }

  /**
   * General event listener for the nav-back button of all controllers.
   * It triggers 'Navigation.nagivateBack'
   *
   * @protected
   */
  protected onNavBack(): void {
    // Navigation.getInstance().navigateBack()
  }

  /**
   * General event listener for the 'home icon press event' of all controllers.
   * It triggers a navigation to the launchpad
   *
   * @protected
   */
  protected onHomeIconPressed(): void {
    // Navigation.getInstance().navigateTo(destinations.launchpad)
  }

  /**
   * This is the event handler for the filterbar's clear event.
   * The FilterBar will be triggered to clear all filter values and afterwards
   * the table will be refreshed with just the 'this._presetFilter'
   *
   * @protected
   */
  protected _onClear() {
    const table = this.byId("jobReqsTable") as Table;
    const listBinding = table.getBinding('items') as ListBinding;

    const filterbar = this.byId('filterbar') as ExtendedFilterBar;
    filterbar.clearFilters();

    listBinding.filter(this._presetFilter, FilterType.Application);
  }

  /**
   * This function applies the binding for the table's rows and applied an
   * optional given filter. A filter is for example necessary when a routing
   * parameter is given to a Controller.
   *
   * @param {BindingParameters} parameters - contains all parameters
   * @property {string} path - the binding path
   * @property {string} templatePath - Any kind of ListItem used as template
   * @property {Filter} [filter] - optional filter for the binding
   * @property {object} [parameters] - optional parameters (like $expand) for the
   *    binding
   *
   * @protected
   */
  protected async _applyBinding(parameters: BindingParameters): Promise<void> {
    const table = <Table>this.byId("jobReqsTable");
    this._presetFilter = <Filter>parameters.filters;

    table?.bindItems({
      path: parameters.path,
      model: 'jobReqs',
      template: await this._getBindingTemplate(parameters.templatePath),
      templateShareable: false,
      filters: this._presetFilter,
      sorter: parameters.sorter,
      parameters: parameters.parameters,
      events: {
        change: (event: ODataListBinding$ChangeEvent) => {
          const binding = event.getSource();
          const appModel = <JSONModel>this.getModel('appData');

          appModel.setProperty('/tableItemsCount', binding.getLength());
        }
      }
    });
  }

  private async _getBindingTemplate(templatePath: string): Promise<ColumnListItem> {
    return <ColumnListItem>(<unknown>await Fragment.load({
      name: templatePath,
      type: 'XML',
      controller: this,
    }));
  }


  /**
   * This event listener toggled the selected state of the corresponding
   * ColumnListItem
   *
   * @param {ListBase$ItemPressEvent} event - fired by the table
   */
  _onListItemPress(event: ListBase$ItemPressEvent) {
    const item = <ColumnListItem> event.getParameter('listItem')
    const type = item.getType()

    if (type === ListType.Active) {
      const selected = item.getSelected()
      item.setSelected(!selected)

      const table = <Table>item.getParent()
      table.fireSelectionChange()
    } else if (type === ListType.Navigation) {
      const control = item.getCells()[0]

      if (control instanceof Link) {
        control.firePress()
      }
    }
  }

  /**
   * This event handler updates the selected items counter in the 'appData'
   * model
   *
   * @param {sap.m.Table.SelectionChangeEvent} event - fired by the table
   */
  public _onSelectionChange(event: ListBase$SelectionChangeEvent) {
    const table = event.getSource();
    const selectedCount = table.getSelectedItems().length;

    const appData = this.getModel('appData') as JSONModel;
    appData.setProperty('/selectedItemsCount', selectedCount);
  }

  /**
   * General event Handler for the filterbar's search-button of all controllers
   *
   * @protected
   */
  protected onSearch(evt: FilterBar$SearchEvent): void {
    if (BaseController.table) {
      const listBinding = BaseController.table.getBinding("items") as ListBinding;

      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
      const filterbar = evt.getSource() as ExtendedFilterBar;
      const filterBarFilter = filterbar.getFilters();

      if (this._presetFilter) {
        filterBarFilter.push(this._presetFilter);
      }

      listBinding.filter(filterBarFilter, FilterType.Application);
    }
  }
}
