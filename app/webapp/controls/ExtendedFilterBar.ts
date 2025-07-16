import DatePicker from 'sap/m/DatePicker'
import DateRangeSelection from 'sap/m/DateRangeSelection'
import MultiComboBox from 'sap/m/MultiComboBox'
import SearchField from 'sap/m/SearchField'
import type { $FilterBarSettings } from 'sap/ui/comp/filterbar/FilterBar'
import FilterBar from 'sap/ui/comp/filterbar/FilterBar'
import type FilterGroupItem from 'sap/ui/comp/filterbar/FilterGroupItem'
import type { MetadataOptions } from 'sap/ui/core/Element'
import Filter from 'sap/ui/model/Filter'
import FilterOperator from 'sap/ui/model/FilterOperator'
import type ListBinding from 'sap/ui/model/ListBinding'

/**
 * @extends FilterBar
 *
 * @namespace schwarzit.hr.journ.ai.recruiting.controller.controls
 * @name schwarzit.hr.journ.ai.recruiting.controller.controls.ExtendedFilterBar
 */
export default class ExtendedFilterBar extends FilterBar {
  public static readonly metadata: MetadataOptions = {
    aggregations: {
      filterGroupItems: {
        type: 'sap.ui.comp.filterbar.FilterGroupItem',
        multiple: true,
      },
    },
    properties: {
      showFilterConfiguration: {
        type: 'boolean',
        defaultValue: false,
      },
    },
  }

  static renderer = {}

  // // The following three lines were generated and should remain as-is to make
  // // TypeScript aware of the constructor signatures.Thus the *.gen.d.ts file is
  // // necessary!
  // constructor(idOrSettings?: string | $ExtendedFilterBarSettings)
  // constructor(id?: string, settings?: $ExtendedFilterBarSettings)
  // constructor(id?: string, settings?: $ExtendedFilterBarSettings) {
  //   super(id, settings)
  // }

  /**
   * @override
   */
  applySettings(settings: $FilterBarSettings, scope?: object): this {
    super.setShowFilterConfiguration(false)
    super.applySettings(settings, scope)

    // Attach to the corresponding change criteria to fire 'filterChange'
    const items = <FilterGroupItem[]> settings.filterGroupItems
    items.forEach((filterGroupItem) => {
      const control = filterGroupItem.getControl()

      if (control instanceof SearchField) {
        control.attachChange(() => this._change(filterGroupItem))
      } else if (control instanceof MultiComboBox) {
        control.attachSelectionChange(() => this._change(filterGroupItem))
      } else if (control instanceof DateRangeSelection) {
        control.attachChange(() => this._change(filterGroupItem))
      } else if (control instanceof DatePicker) {
        control.attachChange(() => this._change(filterGroupItem))
      }
    })

    return this
  }

  /**
   * This is the event handler for all set FilterGroupItems. It is called when
   * the corresponding search criteria changed and thus the 'filterChange' event
   * is fired
   *
   * @private
   */
  _change(item: FilterGroupItem) {
    this.fireFilterChange()

    // set filter on child FieldGroupItem
    this._filterChild(item)
  }

  /**
   * For the given FilterGroupItem (FGI), its child FGI will be filtered
   * according to the selected value(s) of the given item.
   * The given control must have the custom data properties 'childName' which
   * is the child's name in the FilterBar, and 'childPath' which will be used
   * as filter-path of the child's binding.
   *
   * @param {FilterGroupItem} item - for which the child should be filtered
   * @private
   */
  private _filterChild(item: FilterGroupItem) {
    const childName = item.data('childName')
    if (childName) {
      const filters = this.getFilters([item])
      const items = this.getFilterGroupItems()

      const childPath = <string>item.data('childPath')
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      const childFilters = filters.map((filter) =>
        this._createFilter(childPath, FilterOperator.EQ, filter.getValue1())
      )

      const childItem = items.find((item) => item.getName() === childName)
      const childControl = childItem?.getControl()
      if (childControl instanceof SearchField) {
        // nothing to filter
        childControl.setValue()
      } else if (childControl instanceof MultiComboBox) {
        const binding = <ListBinding> childControl.getBinding('items')
        binding.filter(childFilters)

        childControl.setSelectedKeys([])
      } else if (childControl instanceof DateRangeSelection) {
        // nothing to filter
        childControl.setDateValue(null)
        childControl.setSecondDateValue(null)
      } else if (childControl instanceof DatePicker) {
        // nothing to filter
        childControl.setDateValue(null)
      }

      if (childItem) {
        this._filterChild(childItem)
      }
    }
  }

  /**
   * This function determines all values from the FilterBar and creates the
   * filters accordingly
   *
   * @returns {Filter[]} the filters
   * @public
   */
  getFilters(filterItems?: FilterGroupItem[]): Filter[] {
    filterItems = filterItems ?? super.getAllFilterItems(true);
    const filters: Filter[] = []

    for (const filterItem of filterItems) {
      // do not return invisible filters
      const filterVisibility = filterItem.getVisibleInFilterBar();
      if (!filterVisibility) continue

      const filterName = filterItem.getEntityTypeName()
      const control = filterItem.getControl()

      // Check the control type and get its value accordingly
      if (control instanceof SearchField) {
        const value = control.getValue()

        if (value) {
          const valueFilter = this._createFilter(filterName, FilterOperator.Contains, value)
          const idFilter = this._createFilter('ID', FilterOperator.EQ, value)

          filters.push(
            new Filter({
              filters: [valueFilter, idFilter],
              and: false,
            })
          )
        }
      } else if (control instanceof MultiComboBox) {
        const selectedKeys = control.getSelectedKeys()

        // TODO: We probarly have to take 'value' instead of 'key'
        selectedKeys.forEach((key) => {
          filters.push(this._createFilter(filterName, FilterOperator.EQ, key))
        })
      } else if (control instanceof DateRangeSelection) {
        // DateRange first, since it is an extension of sap.m.DatePicker
        const startDate = control.getDateValue()
        const endDate = control.getSecondDateValue()

        if (startDate && endDate) {
          const startDateString = startDate.toISOString()
          const endDateString = endDate.toISOString()
          filters.push(this._createFilter(filterName, FilterOperator.BT, startDateString, endDateString))
        }
      } else if (control instanceof DatePicker) {
        const dateValue = control.getDateValue()

        if (dateValue) {
          const dateString = dateValue.toISOString()
          filters.push(this._createFilter(filterName, FilterOperator.EQ, dateString))
        }
      }
    }

    return filters
  }

  /**
   * This function creates a Filter but set 'caseSensitive: false' per default
   *
   * @see Filter
   * @private
   */
  private _createFilter(
    path: string,
    operator: FilterOperator,
    value1: unknown,
    value2?: unknown
  ): Filter {
    return new Filter({
      path,
      operator,
      value1,
      value2,
      caseSensitive: false,
    })
  }

  /**
   * This clears all values from all filter items
   *
   * @public
   */
  clearFilters() {
    const filterItems = super.getAllFilterItems(true)

    filterItems.forEach((item) => {
      const control = item.getControl()

      if (control instanceof SearchField) {
        control.setValue()
      } else if (control instanceof MultiComboBox) {
        control.setSelectedKeys([])
      } else if (control instanceof DateRangeSelection) {
        control.setDateValue(null)
        control.setSecondDateValue(null)
      } else if (control instanceof DatePicker) {
        control.setDateValue(null)
      }
    })
  }
}
